import httpx
import asyncio
from typing import List, Dict, Any, Optional, Set
from datetime import datetime, timedelta, timezone
from app.utils.tree_builder import TreeBuilder
from app.utils.diff_refiner import DiffRefiner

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
MAX_DOC_CHARS = 10000  # [New] 문서 전문 가져올 때 토큰 폭발 방지용 제한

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

    # [New] 최신 커밋 날짜를 기준으로 기간을 자동 계산해주는 헬퍼 메서드
# [Core Logic] 기간 자동 계산
    async def calculate_date_range(self, repo_url: str, branch: str, days: int):
        owner, repo = self._parse_repo_url(repo_url)
        full_name = f"{owner}/{repo}"
        
        # 1. 해당 브랜치의 최신 커밋 날짜 조회
        latest_date = await self.get_latest_commit_date(full_name, branch)
        
        if not latest_date:
            # 커밋이 하나도 없으면 현재 시간 기준 (사실상 분석할 게 없음)
            latest_date = datetime.now(timezone.utc)
            
        # 2. End Date = 최신 커밋 날짜 (프로젝트가 멈춰있어도 마지막 작업 시점 기준)
        end_date = latest_date
        
        # 3. Start Date = End Date - N days
        start_date = end_date - timedelta(days=days)
        
        return start_date, end_date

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

    # [New] 파일의 Raw Content(전문)를 가져오는 메서드
    async def get_raw_file_content(self, repo_full_name: str, file_path: str, ref: str) -> str:
        url = f"https://api.github.com/repos/{repo_full_name}/contents/{file_path}"
        # raw 포맷을 요청하면 base64 디코딩 없이 텍스트를 바로 받을 수 있음
        headers = {
            **self.client.headers,
            "Accept": "application/vnd.github.v3.raw"
        }
        r = await self.client.get(url, params={"ref": ref}, headers=headers)
        if r.status_code == 200:
            return r.text[:MAX_DOC_CHARS] # 너무 긴 문서는 자름
        return ""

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
    ) -> Dict[str, Any]:
        """
        패치와 파일 메타데이터를 함께 반환하도록 수정
        """
        url = f"https://api.github.com/repos/{repo_full_name}/commits/{sha}"
        r = await self.client.get(url)
        if r.status_code != 200:
            return {}

        result = {}
        for f in r.json().get("files", []):
            name = f.get("filename", "")
            patch = f.get("patch", "")
            status = f.get("status", "") # added, modified, removed
            
            if self._is_meaningful_file(name):
                # patch가 없어도(바이너리 등) 파일명은 필요할 수 있으므로 구조 변경
                result[name] = {
                    "patch": patch,
                    "status": status
                }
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

        # 1. 커밋 리스트 가져오기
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
                "documentation_context": "", # [New]
                "change_summary": [],
                "detailed_changes": "No commits found.",
            }

        # 2. PR 정보 & Diff 정보 병렬 수집
        pr_task = self.get_pr_context_for_commits(full_name, commits)
        diff_tasks = [
            self._fetch_commit_file_patches(full_name, c["sha"])
            for c in commits
        ]

        pr_background, *diffs_list = await asyncio.gather(pr_task, *diff_tasks)

        # 3. 파일 분류 (Diff용 vs 문서용)
        file_diffs: Dict[str, List[str]] = {}
        changed_files: Set[str] = set()
        md_files_to_fetch: Set[str] = set() # [New] 전문을 가져올 MD 파일들

        for diff_data in diffs_list:
            for fname, info in diff_data.items():
                patch = info.get("patch", "")
                changed_files.add(fname)

                # [Logic] .md 파일은 Diff 대신 전문을 가져오기 위해 별도 저장
                if fname.endswith(".md"):
                    if info.get("status") != "removed": # 삭제된 파일은 전문 못 가져옴
                        md_files_to_fetch.add(fname)
                else:
                    # 일반 코드는 Diff 저장
                    if patch:
                        file_diffs.setdefault(fname, []).append(patch)

        # 4. [New] 문서 파일 전문(Full Content) 병렬 수집
        # 해당 브랜치의 최신 상태(head) 기준으로 가져옴
        doc_tasks = [
            self.get_raw_file_content(full_name, f, branch)
            for f in md_files_to_fetch
        ]
        doc_contents = await asyncio.gather(*doc_tasks)
        
        # 문서 컨텐츠 포맷팅
        doc_blocks = []
        for fname, content in zip(md_files_to_fetch, doc_contents):
            if content:
                doc_blocks.append(f"### File: {fname} (Full Content)\n{content}\n")
        
        # [수정됨] Step 5. Diff 정제 및 포맷팅
        refiner = DiffRefiner(max_hunk_lines=30) # 한 Hunk당 최대 30줄까지만 표시
        diff_blocks = []

        for fname, patches in file_diffs.items():
            # 1. 파일 하나의 모든 패치를 합침 (git diff 원본 형태 복원)
            # GitHub API는 쪼개진 patch를 줄 수 있으므로 일단 합칩니다.
            raw_full_patch = f"--- a/{fname}\n+++ b/{fname}\n" + "\n".join(patches)
            
            # 2. 정제기 통과
            refined_content = refiner.refine_patch(raw_full_patch)
            
            if refined_content:
                diff_blocks.append(refined_content)

        # 6. 트리 생성
        all_paths = await self.get_all_file_paths(full_name, branch)
        tree = TreeBuilder.build_change_focused_tree(
            file_paths=all_paths,
            changed_files=changed_files,
            max_depth=3,
        )

        return {
            "project_structure": tree,
            "pr_background": pr_background,
            "documentation_context": "\n".join(doc_blocks) if doc_blocks else "No documentation changes.",
            "change_summary": [
                f"{f} ({'DOC' if f.endswith('.md') else len(file_diffs.get(f, []))})" 
                for f in changed_files
            ],
            "detailed_changes": "\n\n".join(diff_blocks) if diff_blocks else "No code diffs found.",
        }