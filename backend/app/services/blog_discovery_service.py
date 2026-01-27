import yaml
import re
import logging
from github import Github, GithubException

logger = logging.getLogger(__name__)

class BlogDiscoveryService:
    def __init__(self, token: str):
        self.g = Github(token)
        self.user = self.g.get_user()
        self.username = self.user.login

    def get_user_blogs(self) -> list:
        """
        사용자의 블로그 목록을 조회합니다.
        1. 메인 기술 블로그 (Chirpy) -> username.github.io
        2. 프로젝트 문서 사이트 (JtD) -> 각 레포의 gh-pages 브랜치
        """
        blogs = []

        # ---------------------------------------------------------
        # 1. 메인 기술 블로그 탐색 (Chirpy)
        # ---------------------------------------------------------
        chirpy_repo_name = f"{self.username}.github.io"
        try:
            repo = self.user.get_repo(chirpy_repo_name)
            
            # _config.yml에서 타이틀 추출
            title = self._get_blog_title(repo, branch="main")
            
            # 카테고리 추출 (Chirpy 방식)
            categories = self._extract_chirpy_categories(repo)

            blogs.append({
                "repo_name": repo.full_name,
                "title": f"[Main] {title}",
                "theme_type": "chirpy",
                "categories": categories,
                "branch": "main" # Chirpy는 소스가 main에 있음
            })
        except GithubException:
            logger.info(f"Main blog {chirpy_repo_name} not found.")

        # ---------------------------------------------------------
        # 2. 프로젝트 문서 사이트 탐색 (Just the Docs)
        # ---------------------------------------------------------
        # 모든 레포지토리를 순회하며 'gh-pages' 브랜치가 있는지 확인
        repos = self.user.get_repos(sort="updated")
        
        for repo in repos:
            # 메인 블로그는 이미 위에서 처리했으므로 패스
            if repo.name == chirpy_repo_name:
                continue

            # gh-pages 브랜치 존재 여부 확인
            if self._has_gh_pages(repo):
                # _config.yml 확인 (gh-pages 브랜치 내부)
                title = self._get_blog_title(repo, branch="gh-pages")
                
                # 카테고리 추출 (Docs 방식 - gh-pages 브랜치의 docs 폴더)
                categories = self._extract_docs_categories(repo)

                if categories: # 카테고리(docs 폴더)가 있는 경우만 블로그로 인정
                    blogs.append({
                        "repo_name": repo.full_name,
                        "title": f"[Docs] {title}",
                        "theme_type": "docs", # just-the-docs
                        "categories": categories,
                        "branch": "gh-pages" # Docs는 gh-pages에 배포됨
                    })

        return blogs

    # =================================================================
    # [Helper] 공통 유틸리티
    # =================================================================
    def _has_gh_pages(self, repo) -> bool:
        """gh-pages 브랜치 존재 여부 체크"""
        try:
            repo.get_branch("gh-pages")
            return True
        except GithubException:
            return False

    def _get_blog_title(self, repo, branch: str) -> str:
        """_config.yml에서 title 필드 추출"""
        try:
            content = repo.get_contents("_config.yml", ref=branch).decoded_content.decode('utf-8')
            config = yaml.safe_load(content)
            return config.get('title', repo.name)
        except:
            return repo.name

    # =================================================================
    # [Logic] Chirpy 카테고리 추출
    # =================================================================
    def _extract_chirpy_categories(self, repo) -> list:
        """
        _posts 폴더 내의 마크다운 파일 헤더(Front Matter)를 스캔하여 categories 추출
        형식: categories: [Tech, Python]
        """
        categories = set()
        try:
            # _posts 폴더 조회
            contents = repo.get_contents("_posts", ref="main")
            
            # API 호출 최소화를 위해 최근 파일 5개만 샘플링하여 스캔
            # (모든 파일을 다 열어보는건 너무 느림)
            sample_count = 0
            for content_file in contents:
                if content_file.name.endswith(".md"):
                    file_content = content_file.decoded_content.decode('utf-8')
                    
                    # 정규식으로 categories: [...] 찾기
                    match = re.search(r'categories:\s*\[(.*?)\]', file_content)
                    if match:
                        # 콤마로 분리 후 첫 번째 항목(대분류)만 사용
                        cats = [c.strip().strip("'\"") for c in match.group(1).split(',')]
                        if cats:
                            categories.add(cats[0])
                    
                    sample_count += 1
                    if sample_count >= 5: break
                    
        except GithubException:
            pass # _posts 폴더가 없으면 패스
            
        return sorted(list(categories))

    # =================================================================
    # [Logic] Just the Docs 카테고리 추출
    # =================================================================
    def _extract_docs_categories(self, repo) -> list:
        """
        gh-pages 브랜치의 docs/ 폴더 내의 1단계 하위 폴더명을 카테고리로 인식
        """
        categories = set()
        try:
            # [중요] ref="gh-pages" 설정 필수
            contents = repo.get_contents("docs", ref="gh-pages")
            
            for content_file in contents:
                if content_file.type == "dir":
                    # 폴더명이 곧 카테고리명 (예: backend, frontend)
                    # 대문자로 변환하여 표시 (Backend)
                    cat_name = content_file.name.replace("-", " ").title()
                    categories.add(cat_name)
                    
        except GithubException:
            pass # docs 폴더가 없으면 패스
            
        return sorted(list(categories))