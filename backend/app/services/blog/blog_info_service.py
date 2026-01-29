import asyncio
import logging
import re
import yaml
from typing import List, Optional, Dict, Any
from app.services.github.github_client import GithubClient
from app.schemas.blog import BlogRepoInfo, BlogPostItem

logger = logging.getLogger(__name__)

class BlogInfoService:
    def __init__(self, token: str):
        self.client = GithubClient(token)

    # =================================================================
    # [Fix 1] 블로그 목록 조회
    # =================================================================
    async def get_my_blog_repos(self) -> List[BlogRepoInfo]:
        try:
            repos = await self.client.fetch_my_repos()
            tasks = [self._analyze_repo(repo) for repo in repos]
            results = await asyncio.gather(*tasks, return_exceptions=True)
            
            blogs = []
            for r in results:
                if isinstance(r, Exception):
                    logger.error(f"Repo analysis failed: {r}")
                    continue
                if r is not None:
                    blogs.append(r)

            blogs.sort(key=lambda x: 0 if x.theme_type == 'chirpy' else 1)
            return blogs

        except Exception as e:
            logger.error(f"Critical error in get_my_blog_repos: {e}")
            return []

    async def _analyze_repo(self, repo: Dict[str, Any]) -> Optional[BlogRepoInfo]:
        try:
            full_name = repo['full_name']
            default_branch = repo['default_branch']
            repo_name = repo['name']
            
            if "github.io" in repo_name.lower():
                config = await self.client.fetch_raw_content(full_name, "_config.yml", default_branch)
                blog_title = self._parse_config_title(config, repo_name) if config else repo_name
                return BlogRepoInfo(
                    repo_name=full_name,
                    blog_title=blog_title,
                    default_branch=default_branch,
                    theme_type="chirpy"
                )
            else:
                try:
                    config = await self.client.fetch_raw_content(full_name, "_config.yml", "gh-pages")
                    if config:
                        return BlogRepoInfo(
                            repo_name=full_name,
                            blog_title=self._parse_config_title(config, repo_name),
                            default_branch="gh-pages", 
                            theme_type="docs"
                        )
                except:
                    pass 
            return None
        except Exception as e:
            return None

    def _parse_config_title(self, content: str, default_title: str) -> str:
        try:
            data = yaml.safe_load(content)
            return data.get('title', default_title)
        except:
            return default_title

    # =================================================================
    # [Fix 2] 카테고리 조회 (인자 개수 오류 수정됨)
    # =================================================================
    async def get_categories(self, repo_name: str, branch: str, theme: str) -> List[str]:
        try:
            if theme == "docs":
                return await self._get_docs_categories(repo_name, branch)
            elif theme in ["chirpy", "tech_blog"]:
                return await self._get_chirpy_categories(repo_name, branch)
            return ["General"]
        except Exception as e:
            logger.error(f"Category fetch failed: {e}")
            return []

    # =================================================================
    # [Fix 3] 포스트 목록 조회 (인자 개수 오류 수정됨)
    # =================================================================
    async def get_posts_by_category(self, repo_name: str, branch: str, theme: str, category: str) -> List[BlogPostItem]:
        try:
            if theme == "docs":
                return await self._get_docs_posts(repo_name, branch, category)
            elif theme in ["chirpy", "tech_blog"]:
                return await self._get_chirpy_posts(repo_name, branch, category)
            return []
        except Exception as e:
            logger.error(f"Post fetch failed: {e}")
            return []

    # --------------------------------------------------------------------------
    # Internal Logic: Docs
    # --------------------------------------------------------------------------
    async def _get_docs_categories(self, repo_name: str, branch: str) -> List[str]:
        # [수정] 3번째 인자 제거 -> 전체 경로 받아온 후 필터링
        all_paths = await self.client.fetch_all_file_paths(repo_name, branch)
        
        categories = set()
        for path in all_paths:
            # docs/ 폴더 아래에 있는 것만 필터링
            if path.startswith("docs/") and "/" in path:
                parts = path.split("/")
                if len(parts) > 2: # docs/Category/file.md 형태 확인
                    categories.add(parts[1])
        return sorted(list(categories))

    async def _get_docs_posts(self, repo_name: str, branch: str, category: str) -> List[BlogPostItem]:
        # [수정] 3번째 인자 제거
        all_paths = await self.client.fetch_all_file_paths(repo_name, branch)
        
        prefix = f"docs/{category}"
        target_files = [f for f in all_paths if f.startswith(prefix) and f.endswith(".md")]
        
        tasks = [self.client.fetch_raw_content(repo_name, f, branch) for f in target_files]
        contents = await asyncio.gather(*tasks)

        posts = []
        for path, content in zip(target_files, contents):
            meta = self._parse_front_matter(content) if content else {}
            title = meta.get("title", path.split("/")[-1].replace(".md", ""))
            
            posts.append(BlogPostItem(
                path=path,
                title=str(title),
                category=category,
                sha="unknown"
            ))
        return sorted(posts, key=lambda x: x.title)

    # --------------------------------------------------------------------------
    # Internal Logic: Chirpy
    # --------------------------------------------------------------------------
    async def _get_chirpy_categories(self, repo_name: str, branch: str) -> List[str]:
        # [수정] 3번째 인자 제거
        all_files = await self.client.fetch_all_file_paths(repo_name, branch)
        
        # _posts/ 폴더 아래에 있는 것만 필터링 및 샘플링
        md_files = [f for f in all_files if f.startswith("_posts/") and f.endswith(".md")][:50]

        tasks = [self.client.fetch_raw_content(repo_name, f, branch) for f in md_files]
        contents = await asyncio.gather(*tasks)

        categories = set()
        for content in contents:
            if not content: continue
            meta = self._parse_front_matter(content)
            cats = meta.get("categories")
            
            if isinstance(cats, list) and cats:
                categories.add(cats[0])
            elif isinstance(cats, str):
                categories.add(cats)
        
        return sorted(list(categories))

    async def _get_chirpy_posts(self, repo_name: str, branch: str, category: str) -> List[BlogPostItem]:
        # [수정] 3번째 인자 제거
        all_files = await self.client.fetch_all_file_paths(repo_name, branch)
        md_files = [f for f in all_files if f.startswith("_posts/") and f.endswith(".md")]

        tasks = [self.client.fetch_raw_content(repo_name, f, branch) for f in md_files]
        contents = await asyncio.gather(*tasks)

        posts = []
        for path, content in zip(md_files, contents):
            if not content: continue
            meta = self._parse_front_matter(content)
            
            cats = meta.get("categories", [])
            is_match = False
            if isinstance(cats, list) and cats and cats[0] == category: is_match = True
            elif isinstance(cats, str) and cats == category: is_match = True

            if is_match:
                posts.append(BlogPostItem(
                    path=path,
                    title=str(meta.get("title", path.split("/")[-1])),
                    category=category,
                    date=str(meta.get("date", ""))[:10],
                    sha="unknown"
                ))
        
        return sorted(posts, key=lambda x: x.date or "", reverse=True)

    def _parse_front_matter(self, content: str) -> dict:
        if not content: return {}
        match = re.search(r"^---\n(.*?)\n---", content, re.DOTALL)
        try:
            return yaml.safe_load(match.group(1)) if match else {}
        except:
            return {}