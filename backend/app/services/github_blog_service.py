import os
import shutil
import subprocess
import uuid
import requests
import logging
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
        """Git 명령 실행"""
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

    def _generate_scss(self, settings: dict) -> str:
        """SCSS 내용 생성"""
        
        # Pydantic 모델 → dict 변환
        if hasattr(settings, 'dict'):
            settings = settings.dict()
        
        # 값 추출
        main_bg = settings.get('main_bg', '#ffffff')
        sidebar_bg = settings.get('sidebar_bg', '#f5f6fa')
        accent = settings.get('sidebar_active_color', '#7253ed')
        font_url = settings.get('font_import_url', '')
        font_family = settings.get('font_family_base', '')
        
        # SCSS 생성
        scss = [
            "/* Eggit Custom Color Scheme */",
            ""
        ]
        
        if font_url:
            scss.append(f"@import url('{font_url}');")
            scss.append("")
        
        if font_family:
            scss.append(f"$base-font: {font_family}, sans-serif;")
            scss.append("")
        
        scss.extend([
            f"$body-bg: {main_bg};",
            f"$sidebar-bg: {sidebar_bg};",
            f"$accent: {accent};",
            "",
            ":root {",
            f"  --main-bg: {main_bg};",
            f"  --sidebar-bg: {sidebar_bg};",
            f"  --accent: {accent};",
            "}",
            ""
        ])
        
        return "\n".join(scss)

    def _write_scss_file(self, work_dir: str, scss_content: str):
        """SCSS 파일 작성"""
        scss_path = os.path.join(work_dir, '_sass', 'color_schemes', 'eggit_custom.scss')
        os.makedirs(os.path.dirname(scss_path), exist_ok=True)
        
        with open(scss_path, 'w', encoding='utf-8') as f:
            f.write(scss_content)
        
        logger.info(f"✅ SCSS 생성: {len(scss_content)} bytes")

    def _update_config(self, config_path: str, replacements: dict):
        """_config.yml 업데이트"""
        with open(config_path, 'r', encoding='utf-8') as f:
            content = f.read()
        
        for key, value in replacements.items():
            content = content.replace(key, str(value or ''))
        
        with open(config_path, 'w', encoding='utf-8') as f:
            f.write(content)

    def _set_color_scheme(self, config_path: str, scheme_name: str):
        """_config.yml에 color_scheme 설정"""
        with open(config_path, 'r', encoding='utf-8') as f:
            lines = f.readlines()
        
        new_lines = []
        found = False
        
        for line in lines:
            if line.strip().startswith('color_scheme:'):
                new_lines.append(f'color_scheme: {scheme_name}\n')
                found = True
            else:
                new_lines.append(line)
        
        if not found:
            new_lines.append(f'\ncolor_scheme: {scheme_name}\n')
        
        with open(config_path, 'w', encoding='utf-8') as f:
            f.writelines(new_lines)

    def _git_deploy(self, work_dir: str, repo_url: str, branch: str):
        """Git 초기화, 커밋, 푸시"""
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
        """GitHub Pages 활성화"""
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
            if res.status_code == 409:  # 이미 존재
                requests.put(url, headers=headers, json=payload)
            logger.info("✅ GitHub Pages 활성화")
        except Exception as e:
            logger.warning(f"Pages 설정 실패: {e}")

    # =================================================================
    # Public 메서드
    # =================================================================

    def deploy_chirpy_blog(self, repo_name: str, user_info: dict):
        """
        Chirpy 기술 블로그 배포
        
        Args:
            repo_name: 레포지토리 이름 (예: 'username.github.io')
            user_info: {
                'github_username': str,
                'blog_title': str,
                'blog_tagline': str,
                'description': str,
                'author_name': str,
                'author_email': str
            }
        """
        work_dir = f"/tmp/eggit_{uuid.uuid4()}"
        
        try:
            logger.info(f"🚀 Chirpy 배포 시작: {repo_name}")
            
            # 1. 템플릿 복사
            template_path = os.path.abspath(CHIRPY_TEMPLATE_PATH)
            shutil.copytree(template_path, work_dir)
            
            # 2. Config 업데이트
            config_path = os.path.join(work_dir, '_config.yml')
            replacements = {
                '__BLOG_TITLE__': user_info.get('blog_title', ''),
                '__BLOG_TAGLINE__': user_info.get('blog_tagline', ''),
                '__BLOG_DESCRIPTION__': user_info.get('description', ''),
                '__GITHUB_USERNAME__': user_info['github_username'],
                '__AUTHOR_NAME__': user_info.get('author_name', user_info['github_username']),
                '__AUTHOR_EMAIL__': user_info.get('author_email', ''),
            }
            self._update_config(config_path, replacements)
            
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
        
        Args:
            target_repo_full_name: "owner/repo" 형식
            project_info: {
                'project_name': str,
                'description': str,
                'theme_settings': dict (optional) - {
                    'main_bg': str,
                    'sidebar_bg': str,
                    'sidebar_active_color': str,
                    'font_import_url': str,
                    'font_family_base': str
                }
            }
        """
        owner, repo = target_repo_full_name.split('/')
        work_dir = f"/tmp/eggit_{uuid.uuid4()}"
        
        try:
            logger.info(f"🚀 Docs 배포 시작: {target_repo_full_name}")
            
            # 1. 템플릿 복사
            template_path = os.path.abspath(DOCS_TEMPLATE_PATH)
            shutil.copytree(template_path, work_dir)
            
            # 2. Config 업데이트
            config_path = os.path.join(work_dir, '_config.yml')
            replacements = {
                '__DOCS_TITLE__': project_info.get('project_name', repo),
                '__DOCS_DESCRIPTION__': project_info.get('description', 'Documentation'),
                '__GITHUB_USERNAME__': owner,
                '__REPO_NAME__': repo,
            }
            self._update_config(config_path, replacements)
            
            # 3. 테마 설정 (있는 경우만)
            if project_info.get('theme_settings'):
                logger.info("🎨 커스텀 테마 적용")
                
                scss_content = self._generate_scss(project_info['theme_settings'])
                self._write_scss_file(work_dir, scss_content)
                self._set_color_scheme(config_path, 'eggit_custom')
            
            # 4. Git 배포
            repo_url = f"https://{self.user_token}@github.com/{target_repo_full_name}.git"
            self._git_deploy(work_dir, repo_url, 'gh-pages')
            
            # 5. GitHub Pages 활성화
            self._enable_github_pages(owner, repo, 'gh-pages', 'legacy')
            
            logger.info("🎉 Docs 배포 완료")
            
        finally:
            if os.path.exists(work_dir):
                shutil.rmtree(work_dir, ignore_errors=True)