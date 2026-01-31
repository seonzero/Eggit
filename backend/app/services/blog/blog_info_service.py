import asyncio
import logging
import re
import yaml
import json
from typing import List, Optional, Dict, Any

from app.services.github.github_client import GithubClient
from app.schemas.blog import BlogRepoInfo, BlogPostItem, BlogStructureResponse
from app.core.config import settings
# [중요] 프로젝트의 Redis 클라이언트를 import 하세요
# from app.core.redis import redis_client 
import redis.asyncio as redis 

logger = logging.getLogger(__name__)

# 임시 Redis 연결 (실제 프로젝트 환경에 맞게 수정 필요)
redis_client = redis.from_url(settings.REDIS_URL, decode_responses=True)

class BlogInfoService:
    def __init__(self, token: str):
        self.client = GithubClient(token)

    # =================================================================
    # [Optimized] 블로그 구조 전체 조회 (캐싱 적용)
    # =================================================================
    async def get_blog_structure(self, repo_name: str, branch: str, theme: str) -> BlogStructureResponse:
        """
        카테고리와 포스트 목록을 한 번에 조회하고 Redis에 캐싱합니다.
        """
        # 1. Redis 캐시 키 생성 (ex: blog_struct:user/repo:main)
        cache_key = f"blog_struct:{repo_name}:{branch}"
        
        try:
            # 2. 캐시 조회
            cached_data = await redis_client.get(cache_key)
            if cached_data:
                data = json.loads(cached_data)
                logger.info(f"✅ Cache Hit for {repo_name}")
                return BlogStructureResponse(**data)
        except Exception as e:
            logger.warning(f"⚠️ Redis unavailable, skipping cache: {e}")

        logger.info(f"⏳ Cache Miss. Fetching from GitHub: {repo_name}")

        # 3. 데이터 조회 (테마별 로직 분기)
        categories = set()
        posts = []

        try:
            if theme == "docs":
                categories, posts = await self._analyze_docs_structure(repo_name, branch)
            elif theme in ["chirpy", "tech_blog"]:
                categories, posts = await self._analyze_chirpy_structure(repo_name, branch)
            else:
                categories = ["General"]
        except Exception as e:
            logger.error(f"❌ Failed to analyze blog structure: {e}")
            return BlogStructureResponse(categories=[], posts=[])

        # 4. 결과 구성
        result = BlogStructureResponse(
            categories=sorted(list(categories)),
            posts=sorted(posts, key=lambda x: x.date or "", reverse=True)
        )

        # 5. Redis 저장 (TTL: 600초 = 10분)
        try:
            await redis_client.set(cache_key, result.model_dump_json(), ex=600)
        except Exception as e:
            logger.error(f"⚠️ Failed to save cache: {e}")

        return result

    # --------------------------------------------------------------------------
    # Internal Logic: Docs (경로 기반 - 내용 조회 X -> 초고속)
    # --------------------------------------------------------------------------
    async def _analyze_docs_structure(self, repo_name: str, branch: str):
        all_paths = await self.client.fetch_all_file_paths(repo_name, branch)
        
        categories = set()
        posts = []

        for path in all_paths:
            # docs/CategoryName/Title.md 형태라고 가정
            if path.startswith("docs/") and path.endswith(".md") and "/" in path:
                parts = path.split("/")
                
                # docs/index.md 같은 루트 파일 처리
                if len(parts) == 2:
                    cat = "General"
                    title = parts[1].replace(".md", "")
                else:
                    cat = parts[1] # 폴더명을 카테고리로 사용
                    title = parts[-1].replace(".md", "")

                categories.add(cat)
                
                # Docs는 파일 내용을 안 읽고 경로로만 처리 (속도 최적화)
                posts.append(BlogPostItem(
                    path=path,
                    title=title.replace("-", " "), # 파일명에서 타이틀 추론
                    category=cat,
                    sha="unknown", # 필요 시 나중에 조회
                    date=None
                ))
        
        return categories, posts

    # --------------------------------------------------------------------------
    # Internal Logic: Chirpy (Front-matter 기반 - 내용 조회 O -> 무거움)
    # --------------------------------------------------------------------------
    async def _analyze_chirpy_structure(self, repo_name: str, branch: str):
        all_files = await self.client.fetch_all_file_paths(repo_name, branch)
        # _posts/ 폴더 파일 필터링
        md_files = [f for f in all_files if f.startswith("_posts/") and f.endswith(".md")]

        # 병렬로 파일 내용 가져오기 (GitHub API 호출이 많으므로 캐싱 필수)
        tasks = [self.client.fetch_raw_content(repo_name, f, branch) for f in md_files]
        contents = await asyncio.gather(*tasks)

        categories = set()
        posts = []

        for path, content in zip(md_files, contents):
            if not content: continue
            
            meta = self._parse_front_matter(content)
            
            # 카테고리 추출
            cats = meta.get("categories", [])
            primary_cat = "Uncategorized"
            if isinstance(cats, list) and cats:
                primary_cat = cats[0]
            elif isinstance(cats, str):
                primary_cat = cats
            
            categories.add(primary_cat)
            
            # 포스트 아이템 생성
            posts.append(BlogPostItem(
                path=path,
                title=str(meta.get("title", path.split("/")[-1])),
                category=primary_cat,
                date=str(meta.get("date", ""))[:10],
                sha="unknown"
            ))

        return categories, posts

    # --------------------------------------------------------------------------
    # Helper: Front Matter 파싱
    # --------------------------------------------------------------------------
    def _parse_front_matter(self, content: str) -> dict:
        if not content: return {}
        # --- 사이의 YAML 데이터 추출
        match = re.search(r"^---\n(.*?)\n---", content, re.DOTALL)
        try:
            return yaml.safe_load(match.group(1)) if match else {}
        except:
            return {}
            
    # --------------------------------------------------------------------------
    # [Existing] 블로그 리포지토리 목록 조회 (유지)
    # --------------------------------------------------------------------------
    async def get_my_blog_repos(self) -> List[BlogRepoInfo]:
        # (기존 코드 유지 - 변경 없음)
        try:
            repos = await self.client.fetch_my_repos()
            tasks = [self._analyze_repo(repo) for repo in repos]
            results = await asyncio.gather(*tasks, return_exceptions=True)
            
            blogs = []
            for r in results:
                if isinstance(r, Exception): continue
                if r is not None: blogs.append(r)

            blogs.sort(key=lambda x: 0 if x.theme_type == 'chirpy' else 1)
            return blogs
        except Exception as e:
            logger.error(f"Critical error in get_my_blog_repos: {e}")
            return []

    async def _analyze_repo(self, repo: Dict[str, Any]) -> Optional[BlogRepoInfo]:
        # (기존 코드 유지)
        try:
            full_name = repo['full_name']
            default_branch = repo['default_branch']
            repo_name = repo['name']
            
            if "github.io" in repo_name.lower():
                config = await self.client.fetch_raw_content(full_name, "_config.yml", default_branch)
                blog_title = self._parse_config_title(config, repo_name) if config else repo_name
                return BlogRepoInfo(repo_name=full_name, blog_title=blog_title, default_branch=default_branch, theme_type="chirpy")
            else:
                try:
                    config = await self.client.fetch_raw_content(full_name, "_config.yml", "gh-pages")
                    if config:
                        return BlogRepoInfo(repo_name=full_name, blog_title=self._parse_config_title(config, repo_name), default_branch="gh-pages", theme_type="docs")
                except: pass
            return None
        except: return None

    def _parse_config_title(self, content: str, default_title: str) -> str:
        try:
            data = yaml.safe_load(content)
            return data.get('title', default_title)
        except: return default_title