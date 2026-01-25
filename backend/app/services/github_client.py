import httpx
import asyncio
from typing import List, Dict, Any, Optional, Set
from datetime import datetime
from app.core.config import settings
from app.utils.tree_builder import TreeBuilder

# =========================================================
# 노이즈 필터링 상수
# =========================================================

IGNORED_EXTENSIONS = {
    '.lock', '.png', '.jpg', '.jpeg', '.gif', '.svg', '.ico',
    '.pdf', '.zip', '.tar', '.gz', '.mp4', '.mov', '.mp3',
    '.woff', '.woff2', '.ttf', '.eot', '.map', '.min.js', '.min.css'
}

IGNORED_DIRS = {
    'node_modules/', 'dist/', 'build/', 'coverage/', '.git/',
    '__pycache__/', '.idea/', '.vscode/', 'venv/', 'env/'
}

# =========================================================
# Github Client
# =========================================================

class GithubClient:
    def __init__(self, token: str):
        self.headers = {
            "Authorization": f"token {token}",
            "Accept": "application/vnd.github.v3+json"
        }
        self.client = httpx.AsyncClient(headers=self.headers, timeout=20.0)

    async def close(self):
        await self.client.aclose()

    # =====================================================
    # Utils
    # =====================================================

    def _parse_repo_url(self, url: str):
        parts = url.rstrip(".git").split("/")
        return parts[-2], parts[-1]

    def _is_meaningful_file(self, filename: str) -> bool:
        if any(filename.endswith(ext) for ext in IGNORED_EXTENSIONS):
            return False
        if any(ignored in filename for ignored in IGNORED_DIRS):
            return False
        return True

    def _summarize_file_change(self, file: Dict) -> str:
        filename = file.get("filename", "")
        status = file.get("status", "")
        additions = file.get("additions", 0)
        deletions = file.get("deletions", 0)
        return f"- {filename} ({status}, +{additions}/-{deletions})"

    # =====================================================
    # Repo / Commit Info
    # =====================================================

    async def get_latest_commit_date(
        self,
        repo_full_name: str,
        branch: str = "main"
    ) -> Optional[datetime]:
        url = f"https://api.github.com/repos/{repo_full_name}/commits/{branch}"
        resp = await self.client.get(url)
        if resp.status_code != 200:
            return None

        date_str = resp.json()["commit"]["committer"]["date"]
        return datetime.fromisoformat(date_str.replace("Z", "+00:00"))

    async def get_all_file_paths(
        self,
        repo_full_name: str,
        branch: str
    ) -> List[str]:
        url = f"https://api.github.com/repos/{repo_full_name}/git/trees/{branch}?recursive=1"
        resp = await self.client.get(url)
        if resp.status_code != 200:
            return []
        return [item["path"] for item in resp.json().get("tree", [])]

    # =====================================================
    # PR Context
    # =====================================================

    async def _fetch_pr_by_commit(
        self,
        repo_full_name: str,
        commit_sha: str
    ) -> Optional[Dict]:
        url = f"https://api.github.com/repos/{repo_full_name}/commits/{commit_sha}/pulls"
        resp = await self.client.get(url)
        if resp.status_code == 200 and resp.json():
            return resp.json()[0]
        return None

    async def get_pr_context_for_commits(
        self,
        repo_full_name: str,
        commits: List[Dict]
    ) -> str:
        tasks = [
            self._fetch_pr_by_commit(repo_full_name, c["sha"])
            for c in commits
        ]

        results = await asyncio.gather(*tasks)
        seen = set()
        lines = []

        for pr in results:
            if not pr:
                continue
            if pr["number"] in seen:
                continue
            seen.add(pr["number"])

            lines.append(f"--- Pull Request #{pr['number']}: {pr['title']} ---")
            lines.append(pr.get("body") or "No description provided.")
            lines.append(f"Merged at: {pr.get('merged_at')}\n")

        return "\n".join(lines)

    # =====================================================
    # Diff Extraction (Change Summary 기반)
    # =====================================================

    async def _fetch_commit_diff(
        self,
        repo_full_name: str,
        commit_sha: str
    ) -> Dict[str, Any]:
        url = f"https://api.github.com/repos/{repo_full_name}/commits/{commit_sha}"
        resp = await self.client.get(url)
        if resp.status_code != 200:
            return {}

        data = resp.json()
        files = data.get("files", [])

        summary = []
        details = []
        changed_files = set()

        for file in files:
            filename = file.get("filename", "")
            patch = file.get("patch", "")

            if not self._is_meaningful_file(filename):
                continue

            changed_files.add(filename)
            summary.append(self._summarize_file_change(file))

            if patch:
                details.append(f"--- {filename} ---\n{patch}")

        return {
            "summary": summary,
            "details": details,
            "changed_files": changed_files
        }

    # =====================================================
    # Main Entry
    # =====================================================

    async def get_filtered_diffs(
        self,
        repo_url: str,
        branch: str,
        start_date: datetime,
        end_date: datetime
    ) -> Dict[str, Any]:

        owner, repo = self._parse_repo_url(repo_url)
        full_name = f"{owner}/{repo}"

        commits_url = f"https://api.github.com/repos/{full_name}/commits"
        params = {
            "sha": branch,
            "since": start_date.isoformat(),
            "until": end_date.isoformat()
        }

        resp = await self.client.get(commits_url, params=params)
        commits = resp.json() if resp.status_code == 200 else []

        if not commits:
            return {
                "project_structure": "",
                "change_summary": [],
                "detailed_changes": "",
                "pr_background": ""
            }

        # 병렬 실행
        pr_task = self.get_pr_context_for_commits(full_name, commits)
        diff_tasks = [
            self._fetch_commit_diff(full_name, c["sha"])
            for c in commits[:15]
        ]

        pr_context, *diff_results = await asyncio.gather(
            pr_task,
            *diff_tasks
        )

        # Diff 통합
        change_summary = []
        detailed_changes = []
        changed_files: Set[str] = set()

        for diff in diff_results:
            change_summary.extend(diff.get("summary", []))
            detailed_changes.extend(diff.get("details", []))
            changed_files |= diff.get("changed_files", set())

        # Change-focused tree
        all_paths = await self.get_all_file_paths(full_name, branch)
        tree_str = TreeBuilder.build_change_focused_tree(
            file_paths=all_paths,
            changed_files=changed_files,
            max_depth=3
        )

        return {
            "project_structure": tree_str,
            "change_summary": change_summary,
            "detailed_changes": "\n".join(detailed_changes),
            "pr_background": pr_context
        }
