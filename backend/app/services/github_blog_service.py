import os
import shutil
import subprocess
import uuid
import requests
import yaml
import logging
from typing import Dict, Optional, Any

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
    def __init__(self, user_token: str):
        self.user_token = user_token

    def _run_cmd(self, cmd: str, cwd: str) -> str:
        """명령어 실행"""
        result = subprocess.run(cmd, shell=True, cwd=cwd, capture_output=True, text=True, timeout=120)
        if result.returncode != 0:
            raise Exception(f"Command failed: {result.stderr}")
        return result.stdout

    def _make_scss(self, settings: dict) -> str:
        """SCSS 파일 내용 생성 - 템플릿 없이 직접 하드코딩"""
        
        # settings가 Pydantic 모델이면 dict로 변환
        if hasattr(settings, 'dict'):
            settings = settings.dict()
        elif hasattr(settings, '__dict__'):
            settings = settings.__dict__
        
        # 값 추출 (기본값 설정)
        main_bg = settings.get('main_bg') or '#ffffff'
        sidebar_bg = settings.get('sidebar_bg') or '#f5f6fa'  
        accent = settings.get('sidebar_active_color') or '#7253ed'
        font_url = settings.get('font_import_url') or ''
        font_family = settings.get('font_family_base') or ''
        
        # SCSS 직접 생성
        lines = [
            "/* Eggit Custom Color Scheme */",
            ""
        ]
        
        if font_url:
            lines.append(f"@import url('{font_url}');")
            lines.append("")
        
        if font_family:
            lines.append(f"$base-font-family: {font_family}, -apple-system, sans-serif;")
        
        lines.extend([
            "",
            f"$body-background: {main_bg};",
            f"$sidebar-background: {sidebar_bg};",
            f"$link-color: {accent};",
            "",
            ":root {",
            f"  --main-bg: {main_bg};",
            f"  --sidebar-bg: {sidebar_bg};",
            f"  --accent: {accent};",
            "}",
            "",
            "body {",
            f"  background-color: {main_bg};",
            "}",
            "",
            ".sidebar {",
            f"  background-color: {sidebar_bg};",
            "}",
            "",
            "a:hover, .active {",
            f"  color: {accent};",
            "}",
            ""
        ])
        
        return "\n".join(lines)

    def _write_scss(self, work_dir: str, scss_content: str) -> str:
        """SCSS 파일 작성"""
        
        # 경로 생성
        scss_dir = os.path.join(work_dir, '_sass', 'color_schemes')
        os.makedirs(scss_dir, exist_ok=True)
        
        scss_file = os.path.join(scss_dir, 'eggit_custom.scss')
        
        # 파일 쓰기
        with open(scss_file, 'w', encoding='utf-8') as f:
            f.write(scss_content)
        
        # 검증
        size = os.path.getsize(scss_file)
        logger.info(f"SCSS 작성: {scss_file} ({size} bytes)")
        
        if size == 0:
            raise Exception("SCSS 파일 크기가 0!")
        
        return scss_file

    def _update_config(self, work_dir: str, replacements: dict):
        """_config.yml 업데이트"""
        config_file = os.path.join(work_dir, '_config.yml')
        
        with open(config_file, 'r', encoding='utf-8') as f:
            content = f.read()
        
        for key, value in replacements.items():
            content = content.replace(key, str(value or ''))
        
        with open(config_file, 'w', encoding='utf-8') as f:
            f.write(content)

    def _add_color_scheme_to_config(self, work_dir: str):
        """_config.yml에 color_scheme 추가"""
        config_file = os.path.join(work_dir, '_config.yml')
        
        with open(config_file, 'r', encoding='utf-8') as f:
            lines = f.readlines()
        
        # color_scheme 라인 찾기
        new_lines = []
        found = False
        for line in lines:
            if line.strip().startswith('color_scheme:'):
                new_lines.append('color_scheme: eggit_custom\n')
                found = True
            else:
                new_lines.append(line)
        
        if not found:
            new_lines.append('\ncolor_scheme: eggit_custom\n')
        
        with open(config_file, 'w', encoding='utf-8') as f:
            f.writelines(new_lines)

    def _git_push(self, work_dir: str, repo_url: str, branch: str):
        """Git commit & push"""
        
        self._run_cmd("git init", work_dir)
        self._run_cmd(f"git checkout -b {branch}", work_dir)
        self._run_cmd("git config user.name 'Eggit Bot'", work_dir)
        self._run_cmd("git config user.email 'bot@eggit.io'", work_dir)
        self._run_cmd("git add -A", work_dir)
        
        # 커밋 전 확인
        status = self._run_cmd("git status --short", work_dir)
        logger.info(f"Git status:\n{status}")
        
        self._run_cmd("git commit -m 'Deploy'", work_dir)
        
        # 커밋 후 확인
        files = self._run_cmd("git ls-tree -r HEAD --name-only", work_dir)
        
        if 'eggit_custom.scss' in files:
            logger.info("✅ SCSS 파일이 커밋됨")
            # 내용 확인
            content = self._run_cmd("git show HEAD:_sass/color_schemes/eggit_custom.scss", work_dir)
            logger.info(f"커밋된 SCSS: {len(content)} bytes")
            if len(content) == 0:
                raise Exception("❌ 커밋된 SCSS가 비어있음!")
        else:
            raise Exception("❌ SCSS 파일이 커밋 안됨!")
        
        self._run_cmd(f"git remote add origin {repo_url}", work_dir)
        self._run_cmd(f"git push origin {branch} --force", work_dir)

    def _enable_pages(self, owner: str, repo: str, branch: str, build_type: str):
        """GitHub Pages 활성화"""
        url = f"https://api.github.com/repos/{owner}/{repo}/pages"
        headers = {
            "Authorization": f"Bearer {self.user_token}",
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28"
        }
        
        payload = {"build_type": "workflow"} if build_type == "workflow" else {"source": {"branch": branch, "path": "/"}}
        
        try:
            res = requests.post(url, headers=headers, json=payload)
            if res.status_code == 409:
                requests.put(url, headers=headers, json=payload)
        except Exception as e:
            logger.warning(f"Pages: {e}")

    def deploy_chirpy_blog(self, repo_name: str, user_info: dict):
        """Chirpy 블로그 배포"""
        work_dir = None
        try:
            work_dir = f"/tmp/eggit_{uuid.uuid4()}"
            os.makedirs(work_dir, exist_ok=True)
            
            # 템플릿 복사
            template = os.path.abspath(CHIRPY_TEMPLATE_PATH)
            shutil.copytree(template, work_dir, dirs_exist_ok=True)
            
            # .gitignore 삭제
            for root, dirs, files in os.walk(work_dir):
                if '.gitignore' in files:
                    os.remove(os.path.join(root, '.gitignore'))
            
            # Config 업데이트
            replacements = {
                '__BLOG_TITLE__': user_info.get('blog_title', ''),
                '__BLOG_TAGLINE__': user_info.get('blog_tagline', ''),
                '__BLOG_DESCRIPTION__': user_info.get('description', ''),
                '__GITHUB_USERNAME__': user_info['github_username'],
                '__AUTHOR_NAME__': user_info.get('author_name', user_info['github_username']),
                '__AUTHOR_EMAIL__': user_info.get('author_email', ''),
            }
            self._update_config(work_dir, replacements)
            
            # Git push
            repo_url = f"https://{self.user_token}@github.com/{user_info['github_username']}/{repo_name}.git"
            self._git_push(work_dir, repo_url, 'main')
            self._enable_pages(user_info['github_username'], repo_name, 'main', 'workflow')
            
            logger.info("🎉 Chirpy 완료")
            
        finally:
            if work_dir and os.path.exists(work_dir):
                shutil.rmtree(work_dir, ignore_errors=True)

    def deploy_docs_site(self, target_repo_full_name: str, project_info: dict):
        """Docs 사이트 배포"""
        owner, repo = target_repo_full_name.split('/')
        work_dir = None
        
        try:
            work_dir = f"/tmp/eggit_{uuid.uuid4()}"
            os.makedirs(work_dir, exist_ok=True)
            
            # 템플릿 복사
            template = os.path.abspath(DOCS_TEMPLATE_PATH)
            shutil.copytree(template, work_dir, dirs_exist_ok=True)
            
            # .gitignore 완전 삭제
            for root, dirs, files in os.walk(work_dir):
                if '.gitignore' in files:
                    os.remove(os.path.join(root, '.gitignore'))
            
            # Config 업데이트
            replacements = {
                '__DOCS_TITLE__': project_info.get('project_name', repo),
                '__DOCS_DESCRIPTION__': project_info.get('description', 'Documentation'),
                '__GITHUB_USERNAME__': owner,
                '__REPO_NAME__': repo,
            }
            self._update_config(work_dir, replacements)
            
            # SCSS 생성 (theme_settings가 있으면)
            if project_info.get('theme_settings'):
                logger.info("테마 설정 발견")
                
                # SCSS 내용 생성
                scss_content = self._make_scss(project_info['theme_settings'])
                logger.info(f"SCSS 생성: {len(scss_content)} bytes")
                
                # SCSS 파일 쓰기
                self._write_scss(work_dir, scss_content)
                
                # Config에 color_scheme 추가
                self._add_color_scheme_to_config(work_dir)
            
            # Git push
            repo_url = f"https://{self.user_token}@github.com/{target_repo_full_name}.git"
            self._git_push(work_dir, repo_url, 'gh-pages')
            self._enable_pages(owner, repo, 'gh-pages', 'legacy')
            
            logger.info("🎉 Docs 완료")
            
        finally:
            if work_dir and os.path.exists(work_dir):
                shutil.rmtree(work_dir, ignore_errors=True)