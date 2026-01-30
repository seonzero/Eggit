import os
import shutil
import subprocess
import uuid
import requests
import logging
import yaml
from typing import Dict, Optional, List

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
    """블로그 배포 서비스 - Chirpy(Tech) & Just-the-Docs(Docs)"""
    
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

    # =================================================================
    # [Helper] Chirpy Config 수정 (전체 필드 주입)
    # =================================================================
    def _update_chirpy_config(self, work_dir: str, user_info: dict):
        """
        Chirpy 테마 전용 설정 주입 (main_bg, sidebar_bg, sidebar_text, active_color, card_bg)
        """
        config_path = os.path.join(work_dir, '_config.yml')
        
        with open(config_path, 'r', encoding='utf-8') as f:
            config = yaml.safe_load(f) or {}

        # 메타데이터
        config['title'] = user_info.get('blog_title', 'My Tech Blog')
        config['tagline'] = user_info.get('blog_tagline', '')
        config['description'] = user_info.get('description', '')
        config['url'] = f"https://{user_info['github_username']}.github.io"
        
        if 'github' not in config: config['github'] = {}
        config['github']['username'] = user_info['github_username']

        if 'social' not in config: config['social'] = {}
        config['social']['name'] = user_info.get('author_name', user_info['github_username'])
        config['social']['email'] = user_info.get('email', '')
        config['social']['links'] = [f"https://github.com/{user_info['github_username']}"]

        # [테마] Chirpy는 5~6개 색상을 'user_custom_theme' 블록으로 전달
        if user_info.get('theme_settings'):
            config['user_custom_theme'] = user_info['theme_settings']

        with open(config_path, 'w', encoding='utf-8') as f:
            yaml.dump(config, f, allow_unicode=True, sort_keys=False, default_flow_style=False)
            
        logger.info("✅ Chirpy _config.yml 업데이트 완료")

    # =================================================================
    # [Helper] Just-the-Docs SCSS 생성 (3가지 핵심 색상 매핑)
    # =================================================================
    def _generate_docs_scss(self, settings: dict) -> str:
        """
        Just-the-Docs 원본 light 테마 변수명에 맞춰 매핑 수정
        1. sidebar_bg -> $sidebar-color
        2. main_bg    -> $body-background-color
        3. link_color -> $link-color & $btn-primary-color
        """
        sidebar_bg = settings.get('sidebar_bg', '#f5f6fa')
        main_bg = settings.get('main_bg', '#ffffff')
        link_color = settings.get('link_color', '#7253ed')
        
        font_url = settings.get('font_import_url', '')
        font_family = settings.get('font_family_base', '')
        
        scss = [
            "/* Eggit Custom Theme for Just-the-Docs */",
            ""
        ]
        
        if font_url:
            scss.append(f"@import url('{font_url}');")
        
        # [중요] 원본 light.scss의 변수명을 정확히 타겟팅
        scss.extend([
            f"$sidebar-color: {sidebar_bg};",          # 사이드바 배경
            f"$body-background-color: {main_bg};",     # 메인 배경
            f"$link-color: {link_color};",             # 링크 색상
            f"$btn-primary-color: {link_color};",      # 버튼 배경색 (원본 변수명 확인)
            f"$search-background-color: {main_bg};",   # 검색창 배경 (통일감)
            ""
        ])

        if font_family:
            # 폰트 패밀리 적용 (JtD는 $font-family-base 사용)
            scss.append(f"$font-family-base: {font_family}, -apple-system, blinkmacsystemfont, 'Segoe UI', roboto, helvetica, arial, sans-serif;")
            
        return "\n".join(scss)

    def _write_docs_scss_file(self, work_dir: str, scss_content: str):
        """JtD 전용 SCSS 파일 저장"""
        scss_path = os.path.join(work_dir, '_sass', 'color_schemes', 'eggit_custom.scss')
        os.makedirs(os.path.dirname(scss_path), exist_ok=True)
        
        with open(scss_path, 'w', encoding='utf-8') as f:
            f.write(scss_content)
        
        logger.info(f"✅ Docs 3-Color SCSS 생성 완료")

    def _update_docs_config(self, work_dir: str, project_info: dict, owner: str, repo: str):
        """
        Just-the-Docs _config.yml 업데이트 및 템플릿 변수 치환
        """
        config_path = os.path.join(work_dir, '_config.yml')
        
        # 1. 먼저 텍스트 레벨에서 __REPO_NAME__ 등 템플릿 변수 일괄 치환
        # (YAML 파서가 처리하기 힘든 aux_links 내부 문자열 등을 해결)
        with open(config_path, 'r', encoding='utf-8') as f:
            content = f.read()
            
        content = content.replace("__REPO_NAME__", repo)
        content = content.replace("__GITHUB_USERNAME__", owner)
        
        # 2. 치환된 텍스트를 다시 YAML 객체로 로드하여 나머지 정보 업데이트
        config = yaml.safe_load(content) or {}

        # 3. 사용자 입력 정보 주입
        config['title'] = project_info.get('project_name', repo)
        config['description'] = project_info.get('description', 'Documentation')
        config['url'] = f"https://{owner}.github.io" # 기본 URL 구조
        config['baseurl'] = f"/{repo}" # /레포이름 형식 유지
        
        # 4. aux_links 정리 (기존 템플릿 찌꺼기 제거 및 신규 생성)
        if 'aux_links' in config:
            # 템플릿에 있던 가짜 링크들 제거
            config['aux_links'].pop('Template Repository', None)
            config['aux_links'].pop('Just the Docs on GitHub', None)
            
            # 실제 프로젝트 링크 추가
            config['aux_links'][f'{repo} on GitHub'] = f"https://github.com/{owner}/{repo}"

        # 5. 커스텀 컬러 스킴 활성화 (eggit_custom.scss 사용 설정)
        config['color_scheme'] = 'eggit_custom'

        # 6. 최종 저장
        with open(config_path, 'w', encoding='utf-8') as f:
            yaml.dump(config, f, allow_unicode=True, sort_keys=False)
            
        logger.info(f"✅ Docs _config.yml 치환 및 업데이트 완료 ({owner}/{repo})")

    def _git_deploy(self, work_dir: str, repo_url: str, branch: str):
        """Git 초기화 및 푸시"""
        self._run_git("git init", work_dir)
        self._run_git(f"git checkout -b {branch}", work_dir)
        self._run_git("git config user.name 'Eggit Bot'", work_dir)
        self._run_git("git config user.email 'bot@eggit.io'", work_dir)
        self._run_git("git add -A", work_dir)
        self._run_git("git commit -m 'Deploy by Eggit'", work_dir)
        self._run_git(f"git remote add origin {repo_url}", work_dir)
        self._run_git(f"git push origin {branch} --force", work_dir)

    # =================================================================
    # [Fix] 브랜치 보호 해제 및 GitHub Pages 강제 활성화
    # =================================================================
    def _enable_github_pages(self, owner: str, repo: str, branch: str, build_type: str):
        """
        GitHub Pages 활성화 및 보호 설정 해제
        1. 브랜치 보호 규칙 삭제 (봇이 강제 푸시/배포할 수 있도록)
        2. Pages 소스 설정 (Workflow 또는 Branch)
        """
        headers = {
            "Authorization": f"Bearer {self.user_token}",
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28"
        }

        # ---------------------------------------------------------
        # 1. [핵심] 브랜치 보호 규칙 제거 (Environment Protection 해결)
        # ---------------------------------------------------------
        # 이 API를 호출해야 "Branch main is not allowed..." 에러가 사라집니다.
        protection_url = f"https://api.github.com/repos/{owner}/{repo}/branches/{branch}/protection"
        try:
            # 보호 규칙 삭제 요청 (DELETE)
            resp = requests.delete(protection_url, headers=headers)
            
            if resp.status_code == 204:
                logger.info(f"🔓 브랜치 보호 잠금 해제 완료: {branch}")
            elif resp.status_code == 404:
                logger.info(f"ℹ️ 브랜치 보호 규칙이 원래 없습니다: {branch}")
            else:
                logger.warning(f"⚠️ 브랜치 보호 해제 실패 (권한 부족 가능성): {resp.status_code}")
                
        except Exception as e:
            # 보호 규칙이 없거나 권한 문제로 실패해도, 일단 배포 시도는 계속 진행
            logger.warning(f"⚠️ 보호 해제 중 에러 발생: {e}")

        # ---------------------------------------------------------
        # 2. GitHub Pages 활성화
        # ---------------------------------------------------------
        pages_url = f"https://api.github.com/repos/{owner}/{repo}/pages"
        
        if build_type == "workflow":
            # Chirpy 테마용 (GitHub Actions)
            payload = {"build_type": "workflow"}
        else:
            # Docs 테마용 (일반 브랜치 배포)
            payload = {
                "source": {
                    "branch": branch,
                    "path": "/"
                }
            }

        try:
            # 생성 시도 (POST)
            res = requests.post(pages_url, headers=headers, json=payload)
            
            # 409 Conflict (이미 Pages가 있는 경우) -> 수정 (PUT)
            if res.status_code == 409:
                logger.info("ℹ️ GitHub Pages 설정을 업데이트합니다.")
                requests.put(pages_url, headers=headers, json=payload)
            elif res.status_code >= 400:
                logger.error(f"❌ Pages 설정 API 오류: {res.text}")
                
        except Exception as e:
            logger.warning(f"Pages 설정 실패: {e}")


# =================================================================
    # [Core] AI 구조 기반 파일 생성 (분리형 리팩토링)
    # =================================================================
    def _generate_docs_files(self, work_dir: str, nodes: list):
        """
        [진입점] AI 구조를 받아 루트와 docs 폴더로 분리하여 생성 시작
        """
        if not nodes:
            return

        # 1. 최상위 첫 번째 노드 -> 무조건 루트의 대문(index.md)으로 고정
        root_node = nodes[0]
        self._create_root_index(work_dir, root_node)

        # 2. 나머지 노드들 -> 무조건 'docs/' 폴더 안으로 격리하여 생성 시작
        remaining_nodes = nodes[1:]
        if remaining_nodes:
            # 여기서 parent_path를 "docs"로 강제 지정하여 넘김
            self._process_recursive(work_dir, remaining_nodes, parent_path="docs", ancestors=[])

    def _process_recursive(self, work_dir: str, nodes: list, parent_path: str, ancestors: List[str]):
        """
        [재귀] 지정된 parent_path 하위에 파일/폴더를 생성하는 순수 로직
        """
        # 현재 생성할 기준 폴더 경로 (예: work_dir/docs/backend)
        base_path = os.path.join(work_dir, parent_path)
        if not os.path.exists(base_path):
            os.makedirs(base_path, exist_ok=True)

        for node in nodes:
            safe_name = node['title'].lower().replace(" ", "-")
            safe_name = "".join([c for c in safe_name if c.isalnum() or c == "-"])

            # 현재 노드의 실제 경로
            current_path = os.path.join(base_path, safe_name)
            
            # 족보 업데이트
            current_ancestors = ancestors + [node['title']]

            if node['is_directory']:
                os.makedirs(current_path, exist_ok=True)
                
                # 폴더 index.md 생성
                index_content = self._create_front_matter(node, is_index=True, ancestors=ancestors)
                with open(os.path.join(current_path, "index.md"), "w", encoding="utf-8") as f:
                    f.write(index_content)
                
                # 자식 노드 재귀 호출
                # 다음 경로: 현재 parent_path + 내 이름 (예: docs/backend + /api)
                next_parent_path = os.path.join(parent_path, safe_name)
                
                if 'children' in node and node['children']:
                    self._process_recursive(
                        work_dir, 
                        node['children'], 
                        next_parent_path, 
                        current_ancestors
                    )
            else:
                # 일반 파일 생성
                file_content = self._create_front_matter(node, is_index=False, ancestors=ancestors)
                with open(f"{current_path}.md", "w", encoding="utf-8") as f:
                    f.write(file_content)

    def _create_front_matter(self, node: dict, is_index: bool, ancestors: List[str]) -> str:
        """
        Just the Docs용 Front Matter 생성 (parent, grand_parent 로직 추가)
        """
        lines = ["---", "layout: default"]
        lines.append(f"title: \"{node['title']}\"")
        
        # [핵심 로직] 족보(Ancestors)를 분석하여 Parent/Grand Parent 설정
        # ancestors 리스트에는 현재 노드의 부모들이 순서대로 들어있음
        # 예: ['Backend', 'API Reference'] -> 현재 노드는 API Reference의 하위 문서
        
        if len(ancestors) > 0:
            # 바로 위 부모 (Parent)
            parent_title = ancestors[-1]
            lines.append(f"parent: \"{parent_title}\"")
            
            # 그 위 부모 (Grand Parent) - Just the Docs는 3단계 깊이 지원
            if len(ancestors) > 1:
                grand_parent_title = ancestors[-2]
                lines.append(f"grand_parent: \"{grand_parent_title}\"")

        # 네비게이션 순서 (같은 레벨 내에서의 순서)
        if 'nav_order' in node:
            lines.append(f"nav_order: {node['nav_order']}")
        
        # 하위 문서가 있는 폴더형 문서인 경우
        if is_index:
            lines.append("has_children: true")
        
        lines.append("---\n")
        
        # 문서 본문
        lines.append(f"# {node['title']}\n")
        lines.append(f"{node.get('description', 'Auto-generated documentation page.')}\n")
        
        return "\n".join(lines)

    def _create_root_index(self, base_path: str, node: dict):
        """Root index.md는 부모가 없으므로 ancestors 없이 생성"""
        node['nav_order'] = 1 
        # 루트는 항상 has_children: false (또는 생략) 처리하여 사이드바 최상단에 고정
        content = self._create_front_matter(node, is_index=False, ancestors=[]) 
        
        with open(os.path.join(base_path, "index.md"), "w", encoding="utf-8") as f:
            f.write(content)
        
        logger.info(f"✅ Root index.md created from '{node['title']}'")

# =================================================================
# [Public] 배포 메서드
# =================================================================


    # =================================================================
    # 메인 블로그 배포 메서드
    # =================================================================
    def deploy_chirpy_blog(self, repo_name: str, user_info: dict):
        """Chirpy 기술 블로그 배포"""
        work_dir = f"/tmp/eggit_{uuid.uuid4()}"
        try:
            shutil.copytree(os.path.abspath(CHIRPY_TEMPLATE_PATH), work_dir)
            self._update_chirpy_config(work_dir, user_info)
            
            repo_url = f"https://{self.user_token}@github.com/{user_info['github_username']}/{repo_name}.git"
            self._git_deploy(work_dir, repo_url, 'main')
            self._enable_github_pages(user_info['github_username'], repo_name, 'main', 'workflow')
            
            logger.info("🎉 Chirpy 배포 완료")
        finally:
            shutil.rmtree(work_dir, ignore_errors=True)


    # =================================================================
    # docs 블로그 배포 메서드
    # =================================================================

    def deploy_docs_site(self, target_repo_full_name: str, project_info: dict, docs_structure: Optional[dict] = None):
        """
        Just-the-Docs 문서 사이트 배포 (AI 구조 포함)
        :param docs_structure: AI가 생성한 폴더/파일 구조 JSON (옵션)
        """
        owner, repo = target_repo_full_name.split('/')
        work_dir = f"/tmp/eggit_{uuid.uuid4()}"
        
        try:
            # 1. 템플릿 복사
            shutil.copytree(os.path.abspath(DOCS_TEMPLATE_PATH), work_dir)
            
            # 2. [New] AI가 만든 구조가 있다면 파일 생성
            if docs_structure and 'root_structure' in docs_structure:
                logger.info("🧠 AI 문서 구조를 생성합니다...")
                self._generate_docs_files(work_dir, docs_structure['root_structure'])
            
            # 3. 테마 및 설정 적용
            if project_info.get('theme_settings'):
                scss_content = self._generate_docs_scss(project_info['theme_settings'])
                self._write_docs_scss_file(work_dir, scss_content)
            
            self._update_docs_config(work_dir, project_info, owner, repo)
            
            # 4. Git 배포
            repo_url = f"https://{self.user_token}@github.com/{target_repo_full_name}.git"
            
            # gh-pages 브랜치로 배포 (소스코드와 문서를 분리하기 위해 보통 gh-pages 사용)
            self._git_deploy(work_dir, repo_url, 'gh-pages')
            
            # 5. Pages 설정 활성화
            self._enable_github_pages(owner, repo, 'gh-pages', 'legacy')
            
            logger.info(f"🎉 Docs 배포 완료: https://{owner}.github.io/{repo}")
            
        finally:
            if os.path.exists(work_dir):
                shutil.rmtree(work_dir, ignore_errors=True)