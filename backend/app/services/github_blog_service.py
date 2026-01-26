import os
import shutil
import subprocess
import uuid
import requests
import logging
import yaml  # [필수] PyYAML 라이브러리 필요 (pip install PyYAML)
from typing import Dict, Optional

CHIRPY_TEMPLATE_PATH = "./templates/eggit_blog_theme"
DOCS_TEMPLATE_PATH = "./templates/eggit_docs_theme"

logger = logging.getLogger("BlogDeploy")
logger.setLevel(logging.INFO)
if not logger.handlers:
    handler = logging.StreamHandler()
    formatter = logging.Formatter('[%(levelname)s] %(message)s')
    handler.setFormatter(formatter)
    logger.addHandler(handler)
logger.propagate = False


class BlogDeployService:
    """블로그 배포 서비스 - Chirpy & Just-the-Docs"""
    
    def __init__(self, user_token: str):
        self.user_token = user_token

    def _run_git(self, cmd: str, cwd: str) -> str:
        """Git 명령 실행 (동일 유지)"""
        result = subprocess.run(
            cmd, 
            shell=True, 
            cwd=cwd, 
            capture_output=True, 
            text=True, 
            timeout=120
        )
        if result.returncode != 0:
            raise Exception(f"Git command failed: {result.stderr}")
        return result.stdout

    # =================================================================
    # [Helper] Chirpy Config 수정 (YAML 기반)
    # =================================================================
    def _update_chirpy_config(self, work_dir: str, user_info: dict):
        """
        _config.yml 파일에 사용자 정보와 6가지 핵심 테마 설정을 주입합니다.
        문자열 치환 대신 YAML 파서를 사용하여 구조적으로 데이터를 삽입합니다.
        """
        config_path = os.path.join(work_dir, '_config.yml')
        
        # 1. 기존 Config 로드
        with open(config_path, 'r', encoding='utf-8') as f:
            config = yaml.safe_load(f) or {}

        # 2. 기본 메타데이터 업데이트
        config['title'] = user_info.get('blog_title', 'My Tech Blog')
        config['tagline'] = user_info.get('blog_tagline', '')
        config['description'] = user_info.get('description', '')
        config['url'] = f"https://{user_info['github_username']}.github.io"
        
        # GitHub 정보
        if 'github' not in config: config['github'] = {}
        config['github']['username'] = user_info['github_username']

        # 작성자 정보
        if 'social' not in config: config['social'] = {}
        config['social']['name'] = user_info.get('author_name', user_info['github_username'])
        config['social']['email'] = user_info.get('email', '')
        # 소셜 링크 업데이트
        config['social']['links'] = [f"https://github.com/{user_info['github_username']}"]

        # 3. [핵심] 테마 설정 주입 (6 Key Colors)
        # 스키마: {'primary': '...', 'main_bg': '...', ...}
        if user_info.get('theme_settings'):
            config['user_custom_theme'] = user_info['theme_settings']

        # 4. 저장
        with open(config_path, 'w', encoding='utf-8') as f:
            # allow_unicode: 한글 깨짐 방지, sort_keys=False: 순서 유지 노력
            yaml.dump(config, f, allow_unicode=True, sort_keys=False, default_flow_style=False)
            
        logger.info("✅ Chirpy _config.yml 업데이트 완료")

    # =================================================================
    # [Helper] Just-the-Docs SCSS 생성 (변수명 매핑 수정)
    # =================================================================
    def _generate_docs_scss(self, settings: dict) -> str:
        """
        Just-the-Docs를 위한 커스텀 SCSS 생성
        Backend Schema (6 colors) -> JtD SCSS Variables 매핑
        """
        # 1. 스키마 매핑
        # primary -> $accent (링크, 버튼 등)
        accent = settings.get('primary', '#7253ed')
        # main_bg -> $body-bg
        main_bg = settings.get('main_bg', '#ffffff')
        # sidebar_bg -> $nav-bg (사이드바)
        sidebar_bg = settings.get('sidebar_bg', '#f5f6fa')
        # text_color -> $body-text-color
        text_color = settings.get('text_color', '#333333')
        # border_color -> $border-color
        border_color = settings.get('border_color', '#e1e4e8')
        
        font_url = settings.get('font_import_url', '')
        font_family = settings.get('font_family_base', '')
        
        # 2. SCSS 내용 작성
        scss = [
            "/* Eggit Custom Color Scheme for Just-the-Docs */",
            ""
        ]
        
        if font_url:
            scss.append(f"@import url('{font_url}');")
        
        # Just-the-Docs 변수 오버라이드
        # 참고: JtD는 !default를 사용하므로 먼저 선언하면 적용됨
        scss.extend([
            f"$body-background-color: {main_bg};",
            f"$nav-background-color: {sidebar_bg};",
            f"$link-color: {accent};",
            f"$btn-primary-bg: {accent};",
            f"$body-text-color: {text_color};",
            f"$border-color: {border_color};",
            ""
        ])

        if font_family:
            scss.append(f"$font-family-base: {font_family}, sans-serif;")
            
        return "\n".join(scss)

    def _write_docs_scss_file(self, work_dir: str, scss_content: str):
        """SCSS 파일 저장"""
        # Just-the-Docs 구조에 맞춰 _sass/custom/custom.scss 등에 저장하거나
        # 메인 SCSS에서 임포트할 수 있는 경로에 저장
        scss_path = os.path.join(work_dir, '_sass', 'color_schemes', 'eggit_custom.scss')
        os.makedirs(os.path.dirname(scss_path), exist_ok=True)
        
        with open(scss_path, 'w', encoding='utf-8') as f:
            f.write(scss_content)
        
        logger.info(f"✅ Docs SCSS 생성 완료")

    def _update_docs_config(self, work_dir: str, project_info: dict, owner: str, repo: str):
        """Just-the-Docs _config.yml 업데이트"""
        config_path = os.path.join(work_dir, '_config.yml')
        
        with open(config_path, 'r', encoding='utf-8') as f:
            config = yaml.safe_load(f) or {}

        config['title'] = project_info.get('project_name', repo)
        config['description'] = project_info.get('description', 'Documentation')
        config['url'] = f"https://{owner}.github.io/{repo}"
        
        # GitHub Repo 링크 설정 (JtD 전용)
        if 'aux_links' not in config: config['aux_links'] = {}
        config['aux_links']['Just the Docs on GitHub'] = None # 기존 링크 제거
        config['aux_links'][f'{repo} on GitHub'] = f"https://github.com/{owner}/{repo}"

        # 커스텀 스킴 활성화
        config['color_scheme'] = 'eggit_custom'

        with open(config_path, 'w', encoding='utf-8') as f:
            yaml.dump(config, f, allow_unicode=True, sort_keys=False)

    def _git_deploy(self, work_dir: str, repo_url: str, branch: str):
        """Git 초기화 및 강제 푸시 (동일 유지)"""
        self._run_git("git init", work_dir)
        self._run_git(f"git checkout -b {branch}", work_dir)
        self._run_git("git config user.name 'Eggit Bot'", work_dir)
        self._run_git("git config user.email 'bot@eggit.io'", work_dir)
        self._run_git("git add -A", work_dir)
        self._run_git("git commit -m 'Deploy by Eggit'", work_dir)
        self._run_git(f"git remote add origin {repo_url}", work_dir)
        self._run_git(f"git push origin {branch} --force", work_dir)
        logger.info("✅ Git push 완료")

    def _enable_github_pages(self, owner: str, repo: str, branch: str, build_type: str):
        """GitHub Pages API 호출 (동일 유지)"""
        url = f"https://api.github.com/repos/{owner}/{repo}/pages"
        headers = {
            "Authorization": f"Bearer {self.user_token}",
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28"
        }
        payload = (
            {"build_type": "workflow"} if build_type == "workflow" 
            else {"source": {"branch": branch, "path": "/"}}
        )
        try:
            res = requests.post(url, headers=headers, json=payload)
            if res.status_code == 409:
                requests.put(url, headers=headers, json=payload)
            logger.info(f"✅ GitHub Pages 활성화 ({build_type})")
        except Exception as e:
            logger.warning(f"Pages 설정 실패: {e}")

    # =================================================================
    # [Public] 배포 메서드
    # =================================================================

    def deploy_chirpy_blog(self, repo_name: str, user_info: dict):
        """
        Chirpy 기술 블로그 배포
        """
        work_dir = f"/tmp/eggit_{uuid.uuid4()}"
        
        try:
            logger.info(f"🚀 Chirpy 배포 시작: {repo_name}")
            
            # 1. 템플릿 복사
            if not os.path.exists(CHIRPY_TEMPLATE_PATH):
                raise FileNotFoundError(f"Template not found: {CHIRPY_TEMPLATE_PATH}")
            shutil.copytree(os.path.abspath(CHIRPY_TEMPLATE_PATH), work_dir)
            
            # 2. Config 업데이트 (YAML 구조체 주입)
            # 이전의 _update_config (문자열 치환) 대신 _update_chirpy_config 사용
            self._update_chirpy_config(work_dir, user_info)
            
            # 3. Git 배포
            repo_url = f"https://{self.user_token}@github.com/{user_info['github_username']}/{repo_name}.git"
            self._git_deploy(work_dir, repo_url, 'main')
            
            # 4. GitHub Pages 활성화
            self._enable_github_pages(user_info['github_username'], repo_name, 'main', 'workflow')
            
            logger.info("🎉 Chirpy 배포 완료")
            
        finally:
            if os.path.exists(work_dir):
                shutil.rmtree(work_dir, ignore_errors=True)

    def deploy_docs_site(self, target_repo_full_name: str, project_info: dict):
        """
        Just-the-Docs 문서 사이트 배포
        """
        owner, repo = target_repo_full_name.split('/')
        work_dir = f"/tmp/eggit_{uuid.uuid4()}"
        
        try:
            logger.info(f"🚀 Docs 배포 시작: {target_repo_full_name}")
            
            # 1. 템플릿 복사
            if not os.path.exists(DOCS_TEMPLATE_PATH):
                raise FileNotFoundError(f"Template not found: {DOCS_TEMPLATE_PATH}")
            shutil.copytree(os.path.abspath(DOCS_TEMPLATE_PATH), work_dir)
            
            # 2. 테마 설정 SCSS 생성 (변수 매핑 적용)
            if project_info.get('theme_settings'):
                scss_content = self._generate_docs_scss(project_info['theme_settings'])
                self._write_docs_scss_file(work_dir, scss_content)
            
            # 3. Config 업데이트
            self._update_docs_config(work_dir, project_info, owner, repo)
            
            # 4. Git 배포
            repo_url = f"https://{self.user_token}@github.com/{target_repo_full_name}.git"
            self._git_deploy(work_dir, repo_url, 'gh-pages')
            
            # 5. GitHub Pages 활성화
            self._enable_github_pages(owner, repo, 'gh-pages', 'legacy')
            
            logger.info("🎉 Docs 배포 완료")
            
        finally:
            if os.path.exists(work_dir):
                shutil.rmtree(work_dir, ignore_errors=True)