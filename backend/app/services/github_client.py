# =====================================================
# app/services/github_client.py
# =====================================================

import httpx
import asyncio
from typing import List, Dict, Any, Optional, Set
from datetime import datetime
from app.utils.tree_builder import TreeBuilder

IGNORED_EXTENSIONS = {
    '.lock', '.png', '.jpg', '.jpeg', '.gif', '.svg', '.ico',
    '.pdf', '.zip', '.tar', '.gz', '.mp4', '.mov', '.mp3',
    '.woff', '.woff2', '.ttf', '.eot', '.map', '.min.js', '.min.css'
}

IGNORED_DIRS = {
    'node_modules/', 'dist/', 'build/', 'coverage/', '.git/',
    '__pycache__/', '.idea/', '.vscode/', 'venv/', 'env/'
}

MAX_COMMITS = 15
MAX_PATCH_CHARS = 8000


class GithubClient:
    def __init__(self, token: str):
        self.client = httpx.AsyncClient(
            headers={
                "Authorization": f"token {token}",
                "Accept": "application/vnd.github.v3+json",
            },
            timeout=20.0,
        )

    async def close(self):
        await self.client.aclose()

    def _parse_repo_url(self, url: str):
        parts = url.rstrip(".git").split("/")
        return parts[-2], parts[-1]

    def _is_meaningful_file(self, filename: str) -> bool:
        if any(filename.endswith(ext) for ext in IGNORED_EXTENSIONS):
            return False
        if any(d in filename for d in IGNORED_DIRS):
            return False
        return True

    async def get_latest_commit_date(
        self, repo_full_name: str, branch: str = "main"
    ) -> Optional[datetime]:
        url = f"https://api.github.com/repos/{repo_full_name}/commits/{branch}"
        r = await self.client.get(url)
        if r.status_code != 200:
            return None
        date_str = r.json()["commit"]["committer"]["date"]
        return datetime.fromisoformat(date_str.replace("Z", "+00:00"))

    async def get_all_file_paths(
        self, repo_full_name: str, branch: str = "main"
    ) -> List[str]:
        url = f"https://api.github.com/repos/{repo_full_name}/git/trees/{branch}"
        r = await self.client.get(url, params={"recursive": "1"})
        if r.status_code != 200:
            return []
        return [
            item["path"]
            for item in r.json().get("tree", [])
            if item.get("type") == "blob"
        ]

    async def _fetch_pr_by_commit(
        self, repo_full_name: str, sha: str
    ) -> Optional[Dict]:
        url = f"https://api.github.com/repos/{repo_full_name}/commits/{sha}/pulls"
        r = await self.client.get(url)
        if r.status_code == 200 and r.json():
            return r.json()[0]
        return None

    async def get_pr_context_for_commits(
        self, repo_full_name: str, commits: List[Dict]
    ) -> str:
        tasks = [
            self._fetch_pr_by_commit(repo_full_name, c["sha"]) for c in commits
        ]
        results = await asyncio.gather(*tasks)
        seen = set()
        lines = []

        for pr in results:
            if not pr or pr["number"] in seen:
                continue
            seen.add(pr["number"])
            lines.append(f"### PR #{pr['number']}: {pr['title']}")
            lines.append(pr.get("body") or "No description provided.")
            lines.append("")

        return "\n".join(lines)

    async def _fetch_commit_file_patches(
        self, repo_full_name: str, sha: str
    ) -> Dict[str, str]:
        url = f"https://api.github.com/repos/{repo_full_name}/commits/{sha}"
        r = await self.client.get(url)
        if r.status_code != 200:
            return {}

        result = {}
        for f in r.json().get("files", []):
            name = f.get("filename", "")
            patch = f.get("patch", "")
            if patch and self._is_meaningful_file(name):
                result[name] = patch
        return result

    async def get_filtered_diffs(
        self,
        repo_url: str,
        branch: str,
        start_date: datetime,
        end_date: datetime,
    ) -> Dict[str, Any]:

        owner, repo = self._parse_repo_url(repo_url)
        full_name = f"{owner}/{repo}"

        r = await self.client.get(
            f"https://api.github.com/repos/{full_name}/commits",
            params={
                "sha": branch,
                "since": start_date.isoformat(),
                "until": end_date.isoformat(),
            },
        )

        commits = r.json()[:MAX_COMMITS] if r.status_code == 200 else []

        if not commits:
            return {
                "project_structure": "",
                "pr_background": "",
                "change_summary": [],
                "detailed_changes": "No commits found.",
            }

        pr_task = self.get_pr_context_for_commits(full_name, commits)
        diff_tasks = [
            self._fetch_commit_file_patches(full_name, c["sha"])
            for c in commits
        ]

        pr_background, *diffs = await asyncio.gather(pr_task, *diff_tasks)

        file_diffs: Dict[str, List[str]] = {}
        changed_files: Set[str] = set()

        for d in diffs:
            for fname, patch in d.items():
                changed_files.add(fname)
                file_diffs.setdefault(fname, []).append(patch)

        diff_blocks = []
        for fname, patches in file_diffs.items():
            merged = "\n\n".join(patches)[:MAX_PATCH_CHARS]
            diff_blocks.append(f"### {fname}\n{merged}")

        all_paths = await self.get_all_file_paths(full_name, branch)
        tree = TreeBuilder.build_change_focused_tree(
            file_paths=all_paths,
            changed_files=changed_files,
            max_depth=3,
        )

        return {
            "project_structure": tree,
            "pr_background": pr_background,
            "change_summary": [
                f"{f} ({len(p)})" for f, p in file_diffs.items()
            ],
            "detailed_changes": "\n\n".join(diff_blocks)
            if diff_blocks
            else "No diffs found.",
        }
