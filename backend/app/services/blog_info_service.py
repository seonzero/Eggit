import asyncio
import yaml
import re
import logging
from typing import List, Optional, Dict
from app.services.github_client import GithubClient
from app.schemas.blog import BlogRepoInfo, BlogStructureResponse, BlogPostItem

logger = logging.getLogger(__name__)

class BlogInfoService:
    def __init__(self, token: str):
        self.client = GithubClient(token)

    # ---------------------------------------------------------
    # 1. 내 블로그 목록 찾기
    # ---------------------------------------------------------
    async def get_my_blog_repos(self) -> List[BlogRepoInfo]:
        # [Check] Public/Private 모든 레포지토리를 가져오는지 확인 필요
        repos = await self.client.fetch_my_repos()
        
        # 병렬로 각 레포지토리가 블로그인지 검사
        tasks = [self._analyze_repo(repo) for repo in repos]
        results = await asyncio.gather(*tasks)
        
        # None 필터링 및 정렬 (메인 블로그 우선)
        blogs = [r for r in results if r is not None]
        blogs.sort(key=lambda x: 0 if x.theme_type == 'chirpy' else 1)
        
        return blogs

    async def _analyze_repo(self, repo: Dict) -> Optional[BlogRepoInfo]:
        """개별 레포지토리 분석: github.io 또는 gh-pages 브랜치 확인"""
        full_name = repo['full_name']
        default_branch = repo['default_branch']
        
        is_blog = False
        theme = "unknown"
        target_branch = default_branch
        blog_title = repo['name']

        # -----------------------------------------------
        # 조건 A: 메인 블로그 (username.github.io)
        # -----------------------------------------------
        if "github.io" in repo['name'].lower():
            is_blog = True
            theme = "chirpy"
            # 메인 블로그는 _config.yml이 default_branch에 있음
            config_content = await self.client.fetch_raw_content(full_name, "_config.yml", default_branch)
            if config_content:
                blog_title = self._parse_config_title(config_content, default_title=repo['name'])

        # -----------------------------------------------
        # 조건 B: 프로젝트 문서 사이트 (gh-pages 브랜치 보유)
        # -----------------------------------------------
        else:
            # [Fix] gh-pages 브랜치가 있는지 확인해야 함
            # 모든 레포에 대해 get_branch를 호출하면 느릴 수 있으므로,
            # _config.yml 파일을 gh-pages 브랜치에서 가져와보는 것으로 존재 여부 확인 대체 (1번의 호출로 해결)
            
            config_content = await self.client.fetch_raw_content(full_name, "_config.yml", "gh-pages")
            
            if config_content:
                # _config.yml이 gh-pages 브랜치에 존재하면 블로그로 간주
                is_blog = True
                theme = "docs" # 기본값
                target_branch = "gh-pages"
                blog_title = self._parse_config_title(config_content, default_title=repo['name'])
                
                # 내용 기반 테마 재확인 (선택 사항)
                if "just-the-docs" in config_content:
                    theme = "docs"

        if not is_blog:
            return None

        return BlogRepoInfo(
            repo_name=full_name,
            blog_title=blog_title,
            default_branch=target_branch,
            theme_type=theme
        )

    def _parse_config_title(self, content: str, default_title: str) -> str:
        """_config.yml 내용에서 title 파싱"""
        try:
            conf = yaml.safe_load(content)
            return conf.get('title', default_title)
        except:
            return default_title

    # ---------------------------------------------------------
    # 2. 블로그 구조(카테고리/글) 스캔
    # ---------------------------------------------------------
    async def get_blog_structure(self, repo_name: str, branch: str, theme: str) -> BlogStructureResponse:
        # 테마별 포스팅 경로 설정
        search_path = "_posts" if theme == "chirpy" else "docs"
        
        # A. 파일 트리 조회 (recursive)
        all_files = await self.client.fetch_all_file_paths(repo_name, branch)
        
        # B. Markdown 파일 필터링
        target_files = [f for f in all_files if f.startswith(search_path) and f.endswith(".md")]
        
        # C. 파일 내용(Front Matter) 병렬 조회 (최신 50개 제한)
        tasks = [self.client.fetch_raw_content(repo_name, path, branch) for path in target_files[:50]]
        contents = await asyncio.gather(*tasks)

        posts = []
        categories = set()

        for path, content in zip(target_files, contents):
            if not content: continue
            
            meta = self._parse_front_matter(content)
            
            # 카테고리 결정 로직
            cat = "Uncategorized"
            if theme == "chirpy":
                # categories: [Main, Sub] 형태
                cats = meta.get('categories')
                if isinstance(cats, list) and cats: cat = cats[0]
                elif isinstance(cats, str): cat = cats
            elif theme == "docs":
                # Just-The-Docs: parent: CategoryName
                cat = meta.get('parent') or self._infer_category_from_path(path)

            categories.add(cat)
            
            # 포스트 아이템 생성
            # (SHA는 목록 조회 시점엔 불필요하거나 별도 조회, 여기선 unknown 처리)
            posts.append(BlogPostItem(
                path=path,
                title=str(meta.get('title', path.split('/')[-1].replace('.md', ''))),
                category=cat,
                date=str(meta.get('date', ''))[:10],
                sha="unknown" 
            ))

        return BlogStructureResponse(
            categories=sorted(list(categories)),
            posts=sorted(posts, key=lambda x: x.date or "", reverse=True)
        )

    # --- Utils ---
    def _parse_front_matter(self, content: str) -> dict:
        """Markdown 상단의 YAML Front Matter 파싱"""
        match = re.search(r"^---\n(.*?)\n---", content, re.DOTALL)
        if match:
            try: return yaml.safe_load(match.group(1))
            except: pass
        return {}

    def _infer_category_from_path(self, path: str) -> str:
        # docs/Category/File.md -> Category
        parts = path.split('/')
        return parts[1] if len(parts) > 2 else "General"