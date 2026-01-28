import httpx
import asyncio
import json
import re
from typing import List, Dict, Any, Optional, Set, Tuple
from datetime import datetime, timedelta, timezone
from app.utils.tree_builder import TreeBuilder
from app.utils.diff_refiner import DiffRefiner

# =================================================================
# 상수 정의 (Constants)
# =================================================================

IGNORED_EXTENSIONS = {
    '.lock', '.png', '.jpg', '.jpeg', '.gif', '.svg', '.ico',
    '.pdf', '.zip', '.tar', '.gz', '.mp4', '.mov', '.mp3',
    '.woff', '.woff2', '.ttf', '.eot', '.map', '.min.js', '.min.css'
}

IGNORED_DIRS = {
    'node_modules/', 'dist/', 'build/', 'coverage/', '.git/',
    '__pycache__/', '.idea/', '.vscode/', 'venv/', 'env/'
}

TECH_STACK_FILES = {
    "package.json", "requirements.txt", "pyproject.toml", "pom.xml", 
    "build.gradle", "build.gradle.kts", "go.mod", "Gemfile", "composer.json", 
    "Cargo.toml", "Dockerfile", "docker-compose.yml"
}

MAX_COMMITS = 15
MAX_DOC_CHARS = 15000

class GithubClient:
    """
    [GithubClient]
    GitHub API 통신 및 데이터 1차 가공을 담당하는 핵심 클래스입니다.
    5가지 핵심 정보(Tree, Diff, PR, Tech, Readme)를 수집하고 정제하는 로직을 모두 포함합니다.
    """

    def __init__(self, token: str):
        self.client = httpx.AsyncClient(
            headers={
                "Authorization": f"token {token}",
                "Accept": "application/vnd.github.v3+json",
            },
            timeout=40.0,
        )

    async def close(self):
        await self.client.aclose()

    async def __aenter__(self):
        return self

    async def __aexit__(self, exc_type, exc_val, exc_tb):
        await self.close()

    def _parse_repo_url(self, url: str) -> Tuple[str, str]:
        parts = url.rstrip(".git").split("/")
        return parts[-2], parts[-1]

    def _is_meaningful_file(self, filename: str) -> bool:
        if any(filename.endswith(ext) for ext in IGNORED_EXTENSIONS): return False
        if any(d in filename for d in IGNORED_DIRS): return False
        return True

    # =================================================================
    # [Section 0] 프론트엔드 필수 기능 (누락되었던 기능 복구)
    # =================================================================

    async def fetch_my_repos(self) -> List[Dict]:
        """사용자의 레포지토리 목록을 가져옵니다. (프론트엔드 목록 조회용)"""
        url = "https://api.github.com/user/repos"
        params = {"sort": "updated", "direction": "desc", "per_page": 100, "type": "all"}
        try:
            r = await self.client.get(url, params=params)
            if r.status_code == 200:
                return [
                    {
                        "id": repo["id"],
                        "name": repo["name"],
                        "full_name": repo["full_name"],
                        "private": repo["private"],
                        "html_url": repo["html_url"],
                        "description": repo.get("description", ""),
                        "default_branch": repo.get("default_branch", "main"),
                    }
                    for repo in r.json()
                ]
            return []
        except Exception:
            return []

    # =================================================================
    # [Section 1] Atomic Fetchers (기본 데이터 수집)
    # =================================================================

    async def fetch_all_file_paths(self, full_name: str, branch: str) -> List[str]:
        """Git Tree API를 통해 전체 파일 목록 조회"""
        url = f"https://api.github.com/repos/{full_name}/git/trees/{branch}"
        try:
            r = await self.client.get(url, params={"recursive": "1"})
            if r.status_code == 200:
                return [item["path"] for item in r.json().get("tree", []) if item.get("type") == "blob"]
            return []
        except:
            return []

    async def fetch_raw_content(self, full_name: str, path: str, branch: str) -> str:
        """파일 Raw Content 조회"""
        url = f"https://api.github.com/repos/{full_name}/contents/{path}"
        headers = {**self.client.headers, "Accept": "application/vnd.github.v3.raw"}
        try:
            r = await self.client.get(url, params={"ref": branch}, headers=headers)
            return r.text[:MAX_DOC_CHARS] if r.status_code == 200 else ""
        except:
            return ""

    async def calculate_date_range(self, repo_url: str, branch: str, days: int) -> Tuple[datetime, datetime]:
        """최신 커밋 기준 날짜 범위 계산"""
        owner, repo = self._parse_repo_url(repo_url)
        full_name = f"{owner}/{repo}"
        
        url = f"https://api.github.com/repos/{full_name}/commits/{branch}"
        try:
            r = await self.client.get(url)
            if r.status_code == 200:
                date_str = r.json()["commit"]["committer"]["date"]
                end_date = datetime.fromisoformat(date_str.replace("Z", "+00:00"))
            else:
                end_date = datetime.now(timezone.utc)
        except:
            end_date = datetime.now(timezone.utc)
            
        start_date = end_date - timedelta(days=days)
        return start_date, end_date

    # =================================================================
    # [Section 2] The 5 Core Features (데이터 조회 및 정제 로직)
    # =================================================================

    # 1. Tech Stack
    # -----------------------------------------------------------------
    async def analyze_tech_stack(self, full_name: str, branch: str, all_paths: List[str] = None) -> str:
        """기술 스택 파일 분석 및 정제"""
        if not all_paths:
            all_paths = await self.fetch_all_file_paths(full_name, branch)
            
        target_files = [
            f for f in all_paths 
            if f in TECH_STACK_FILES or (f.count('/') <= 1 and f.split('/')[-1] in TECH_STACK_FILES)
        ]
        
        if not target_files:
            return "No dependency definition files found."

        contents = await asyncio.gather(*[self.fetch_raw_content(full_name, f, branch) for f in target_files])
        
        result_lines = []
        for fname, content in zip(target_files, contents):
            if content:
                refined = self._refine_tech_file_content(fname, content)
                result_lines.append(f"--- File: {fname} ---\n{refined}\n")
        
        return "\n".join(result_lines)

    def _refine_tech_file_content(self, filename: str, content: str) -> str:
        """(Internal) 기술 파일 내용 압축/정제 로직"""
        try:
            if "requirements.txt" in filename:
                libs = [line.split('==')[0].strip() for line in content.splitlines() 
                        if line.strip() and not line.startswith('#')]
                return ", ".join(libs)
            elif "package.json" in filename:
                data = json.loads(content)
                deps = list(data.get("dependencies", {}).keys())
                dev_deps = list(data.get("devDependencies", {}).keys())
                return json.dumps({"dependencies": deps, "devDependencies": dev_deps}, separators=(',', ':'))
            elif "gradle" in filename:
                libs = re.findall(r"(?:implementation|api|compileOnly)\s+['\"]([^'\"]+)['\"]", content)
                return ", ".join([lib.split(':')[0] for lib in libs])
            
            lines = content.splitlines()
            return "\n".join(lines[:50]) + ("..." if len(lines) > 50 else "")
        except:
            return content[:1000]

    # 2. Readme (Documentation)
    # -----------------------------------------------------------------
    async def analyze_readme(self, full_name: str, branch: str) -> str:
        """README 파일 검색 및 반환"""
        candidates = ["README.md", "readme.md", "README.txt", "ReadMe.md"]
        for name in candidates:
            content = await self.fetch_raw_content(full_name, name, branch)
            if content:
                return content
        return "No README found."

    # 3. Code Diff (Detailed Changes)
    # -----------------------------------------------------------------
    async def analyze_code_changes(self, full_name: str, branch: str, start_dt: datetime, end_dt: datetime) -> Dict[str, Any]:
        """
        기간 내 커밋 조회 -> 파일별 Patch 수집 -> 정제(Refining)
        반환값: { "detailed_changes": str, "changed_files": Set[str], "commits": List[Dict] }
        """
        # 1. 커밋 리스트 조회
        url = f"https://api.github.com/repos/{full_name}/commits"
        params = {"sha": branch, "since": start_dt.isoformat(), "until": end_dt.isoformat(), "per_page": MAX_COMMITS}
        try:
            r = await self.client.get(url, params=params)
            commits = r.json() if r.status_code == 200 else []
        except:
            commits = []

        if not commits:
            return {"detailed_changes": "", "changed_files": set(), "commits": []}

        # 2. 각 커밋의 상세 Diff 병렬 조회
        diff_tasks = [self.client.get(f"https://api.github.com/repos/{full_name}/commits/{c['sha']}") for c in commits]
        diff_responses = await asyncio.gather(*diff_tasks)

        refiner = DiffRefiner(max_hunk_lines=30)
        refined_diffs = []
        changed_files = set()

        for resp in diff_responses:
            if resp.status_code != 200: continue
            data = resp.json()
            for f in data.get("files", []):
                filename = f.get("filename")
                patch = f.get("patch")
                
                if filename and patch and self._is_meaningful_file(filename):
                    changed_files.add(filename)
                    # Diff 정제
                    raw_diff = f"--- a/{filename}\n+++ b/{filename}\n{patch}"
                    refined = refiner.refine_patch(raw_diff)
                    if refined: refined_diffs.append(refined)

        return {
            "detailed_changes": "\n\n".join(refined_diffs),
            "changed_files": changed_files,
            "commits": commits
        }

    # 4. Pull Requests
    # -----------------------------------------------------------------
    async def analyze_prs(self, full_name: str, commits: List[Dict]) -> str:
        """커밋 리스트와 연관된 PR 정보 수집"""
        if not commits: return ""
        
        pr_tasks = [self.client.get(f"https://api.github.com/repos/{full_name}/commits/{c['sha']}/pulls") for c in commits]
        pr_responses = await asyncio.gather(*pr_tasks)
        
        seen_prs = set()
        result_lines = []
        
        for resp in pr_responses:
            if resp.status_code == 200:
                prs = resp.json()
                if prs:
                    pr = prs[0] # 첫 번째 연관 PR 사용
                    if pr['number'] not in seen_prs:
                        seen_prs.add(pr['number'])
                        result_lines.append(f"### PR #{pr['number']}: {pr['title']}\n{pr.get('body', '')[:500]}")

        return "\n\n".join(result_lines)

    # 5. Project Tree Structure
    # -----------------------------------------------------------------
    def build_project_tree(self, all_paths: List[str], changed_files: Set[str] = None) -> str:
        """파일 리스트를 트리 구조 문자열로 변환 (변경된 파일 마킹 포함)"""
        return TreeBuilder.build_change_focused_tree(
            file_paths=all_paths,
            changed_files=changed_files or set(),
            max_depth=4
        )

    # =================================================================
    # [Section 3] Composite Methods (기존 코드와의 호환성 유지용)
    # =================================================================

    async def get_filtered_diffs(self, repo_url: str, branch: str, start_date: datetime, end_date: datetime) -> Dict[str, Any]:
        """
        [Legacy Support] 블로그 포스팅용 통합 데이터 조회
        기존 Worker가 호출하던 메서드 시그니처를 그대로 유지합니다.
        """
        owner, repo = self._parse_repo_url(repo_url)
        full_name = f"{owner}/{repo}"

        # 1. 파일 목록 조회 (Tree용)
        all_paths = await self.fetch_all_file_paths(full_name, branch)

        # 2. Diff & Commits 분석
        diff_data = await self.analyze_code_changes(full_name, branch, start_date, end_date)
        
        # 3. PR 분석
        pr_background = await self.analyze_prs(full_name, diff_data["commits"])

        # 4. 트리 생성
        tree_str = self.build_project_tree(all_paths, diff_data["changed_files"])

        # 5. 문서 파일(Markdown) 별도 조회 (기존 로직 유지)
        doc_files = [f for f in diff_data["changed_files"] if f.endswith(".md")]
        doc_contents = await asyncio.gather(*[self.fetch_raw_content(full_name, f, branch) for f in doc_files])
        doc_context = "\n".join([f"### {f}\n{c}" for f, c in zip(doc_files, doc_contents) if c])

        return {
            "project_structure": tree_str,
            "detailed_changes": diff_data["detailed_changes"],
            "pr_background": pr_background,
            "documentation_context": doc_context,
            "change_summary": list(diff_data["changed_files"])
        }

    async def get_docs_context(self, repo_url: str, branch: str = "main") -> Dict[str, str]:
        """
        [Legacy Support] 문서 사이트 생성용 데이터 조회
        """
        owner, repo = self._parse_repo_url(repo_url)
        full_name = f"{owner}/{repo}"

        # 병렬로 데이터 수집
        all_paths_task = self.fetch_all_file_paths(full_name, branch)
        readme_task = self.analyze_readme(full_name, branch)
        
        all_paths, readme = await asyncio.gather(all_paths_task, readme_task)
        
        # Tech Stack은 파일 목록이 필요하므로 await 이후 호출
        tech_stack = await self.analyze_tech_stack(full_name, branch, all_paths)
        tree_str = self.build_project_tree(all_paths) # 변경 파일 없음 = 전체 트리

        return {
            "repo_name": full_name,
            "file_tree": tree_str,
            "tech_stack": tech_stack,
            "readme_summary": readme
        }
    
    # 기존 코드에서 사용하던 별칭(Alias) 메서드들
    get_tech_stack_context = analyze_tech_stack