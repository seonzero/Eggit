import asyncio
import logging
from celery import Celery
from app.core.config import settings
from celery.utils.log import get_task_logger
# 서비스 임포트
from app.services.github_blog_service import BlogDeployService
from app.services.github_client import GithubClient
from app.services.github_context_builder import GithubContextBuilder
from app.services.ai.ai_docs_site_generator import AiDocsBlogGenerator  # AI 서비스

# [Fix] 로거 설정을 변경 (기존 logging.getLogger 삭제)
# Celery 워커 환경에 최적화된 로거를 가져옵니다.
logger = get_task_logger(__name__)

celery_app = Celery(
    "eggit_worker",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.CELERY_RESULT_BACKEND
)

celery_app.conf.update(
    task_serializer="json",
    result_serializer="json",
    accept_content=["json"],
    result_expires=3600,  # 결과 1시간 유지
)


# =================================================================
# 1. 기술 블로그 배포 워커 (Chirpy)
# =================================================================
@celery_app.task(bind=True)
def task_deploy_chirpy(self, token: str, repo_name: str, user_info: dict):
    """
    [Async] 메인 기술 블로그(Chirpy 테마) 배포 작업
    """
    try:
        service = BlogDeployService(user_token=token)
        service.deploy_chirpy_blog(repo_name, user_info)
        return {"status": "success", "repo": repo_name, "type": "chirpy"}
    except Exception as e:
        logger.error(f"❌ Chirpy Deploy Task Failed: {e}")
        raise self.retry(exc=e, countdown=10, max_retries=3)


# =================================================================
# 2. 문서 사이트 배포 워커 (Docs - AI Integration)
# =================================================================
@celery_app.task(bind=True)
def task_deploy_docs(self, token: str, target_repo: str, project_info: dict):
    """
    [Async] AI 기반 문서 사이트 배포 작업
    Process:
    1. GitHubRepo 분석 (Context Builder)
    2. AI 구조 생성 (LangChain)
    3. 로컬 템플릿 생성 및 파일 주입 (BlogDeployService)
    4. GitHub gh-pages 배포
    """
    logger.info(f"🚀 Starting Docs Deployment for: {target_repo}")

    async def generate_ai_content():
        # 1. 데이터 수집
        builder = GithubContextBuilder(token, target_repo)
        # 구조 생성에 필요한 핵심 데이터만 수집
        context = await (
            builder
            .with_tree()
            .with_readme()
            .with_tech_stack()
            .build()
        )
        
        if not context:
            logger.warning("⚠️ Failed to fetch repo context. Deploying empty docs.")
            return None

        context["repo_name"] = target_repo

        # 2. AI 구조 생성
        logger.info("🧠 Generating documentation structure with AI...")
        ai_service = AiDocsBlogGenerator()
        structure_data = await ai_service.generate_structure(context)
        
        return structure_data

    try:
        # 비동기 로직 실행 (Context 수집 + AI 생성)
        try:
            loop = asyncio.get_event_loop()
        except RuntimeError:
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
            
        # AI 결과 받아오기 (실패해도 배포는 진행되도록 None 처리)
        docs_structure = None

        try:
            docs_structure = loop.run_until_complete(generate_ai_content())
            if docs_structure and "root_structure" in docs_structure:
                logger.info(f"✅ AI Generated {len(docs_structure['root_structure'])} categories.")
            else:
                logger.warning("⚠️ AI structure generation returned empty.")
        except Exception as ai_error:
            logger.error(f"❌ AI Generation skipped due to error: {ai_error}")
            # AI 실패 시에도 기본 템플릿 배포는 진행

        # 3. 파일 생성 및 배포 (BlogDeployService가 통합 처리)
        service = BlogDeployService(user_token=token)
        
        # docs_structure를 넘겨주면 서비스 내부에서 로컬 파일 생성 후 푸시함
        service.deploy_docs_site(target_repo, project_info, docs_structure=docs_structure)
        
        return {
            "status": "success", 
            "repo": target_repo, 
            "type": "docs",
            "ai_generated": bool(docs_structure)
        }

    except Exception as e:
        logger.error(f"❌ Docs Deploy Task Failed: {e}")
        raise self.retry(exc=e, countdown=10, max_retries=3)


# =================================================================
# 3. 레포 분석 워커 (Debug Console용)
# =================================================================
@celery_app.task(bind=True)
def task_analyze_repo_context(self, token: str, request_data: dict):
    repo_url = request_data.get("target_repo")
    branch = request_data.get("branch", "main")
    period_days = request_data.get("period_days", 3)
    
    include_list = request_data.get("include", ["tree", "diffs", "prs", "tech", "readme"])

    logger.info(f"🛠 [Analysis] Starting dynamic analysis for: {repo_url}")

    async def run_builder():
        builder = GithubContextBuilder(token, repo_url)
        builder.set_branch(branch).set_period(period_days)
        
        if "tree" in include_list: builder.with_tree()
        if "diffs" in include_list: builder.with_diffs()
        if "prs" in include_list: builder.with_prs()
        if "tech" in include_list: builder.with_tech_stack()
        if "readme" in include_list: builder.with_readme()
        if "features" in include_list: builder.with_features()

        return await builder.build()

    try:
        try:
            loop = asyncio.get_event_loop()
        except RuntimeError:
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)

        result_data = loop.run_until_complete(run_builder())

        if not result_data:
            return {"status": "empty", "message": "No data found."}

        return result_data

    except Exception as e:
        logger.error(f"❌ [Analysis] Task Failed: {str(e)}")
        raise self.retry(exc=e, countdown=5, max_retries=2)


# =================================================================
# 4. AI 구조 생성 테스트 워커 (Debug Console용)
# =================================================================
@celery_app.task(bind=True)
def task_generate_docs_structure(self, token: str, request_data: dict):
    repo_url = request_data.get("target_repo")
    branch = request_data.get("branch", "main")
    
    repo_name = repo_url.split("/")[-1] if "/" in repo_url else repo_url

    logger.info(f"🧠 [AI Debug] Generating Docs Structure for: {repo_url}")

    async def run_pipeline():
        builder = GithubContextBuilder(token, repo_url)
        builder.set_branch(branch)
        
        context = await (
            builder
            .with_tree()
            .with_readme()
            .with_tech_stack()
            .build()
        )
        
        if not context:
            return None

        context["repo_name"] = repo_name

        ai_service = AiDocsBlogGenerator()
        structure_data = await ai_service.generate_structure(context)
        
        return structure_data

    try:
        try:
            loop = asyncio.get_event_loop()
        except RuntimeError:
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)

        result = loop.run_until_complete(run_pipeline())
        
        if not result:
            return {"status": "failed", "message": "Failed to collect repo data."}

        return {
            "status": "success",
            "result": result
        }

    except Exception as e:
        logger.error(f"❌ [AI Debug] Task Failed: {str(e)}")
        raise self.retry(exc=e, countdown=5, max_retries=2)
    
# =================================================================
# 5. AI 포스팅용 워커 
# =================================================================

@celery_app.task(bind=True)
def task_post_to_blog(self, token: str, post_data: dict):
    """
    사용자가 최종 수정한 마크다운을 GitHub 블로그에 업로드 (Commit)
    """
    try:
        from github import Github
        g = Github(token)
        repo = g.get_repo(post_data['target_blog_repo'])
        
        # 파일 경로 결정 로직
        # Chirpy: _posts/YYYY-MM-DD-title.md
        # Docs: docs/Category/title.md (혹은 카테고리가 없으면 루트)
        
        # 여기서는 간단하게 Chirpy 스타일(_posts)을 기본으로 하거나
        # Just the Docs라면 docs/카테고리/파일명 으로 분기 처리 필요
        
        # (간소화된 예시: _posts 폴더가 있으면 거기로, 아니면 docs로)
        path = ""
        try:
            repo.get_contents("_posts")
            path = f"_posts/{post_data['file_name']}"
        except:
            # _posts가 없으면 Just the Docs로 가정하고 docs/카테고리/파일명
            # 카테고리 폴더가 없으면 생성해야 함 (GitHub API는 파일 생성 시 자동 폴더 생성됨)
            category_slug = post_data['category'].lower().replace(" ", "-")
            path = f"docs/{category_slug}/{post_data['file_name']}"

        # 파일 생성 (Commit)
        repo.create_file(
            path=path,
            message=f"New post: {post_data['file_name']}",
            content=post_data['markdown_content'],
            branch="main" # 혹은 gh-pages
        )
        
        return {"status": "success", "url": f"https://github.com/{post_data['target_blog_repo']}/blob/main/{path}"}
        
    except Exception as e:
        # 파일 중복 에러 등 처리
        print(f"Post failed: {e}")
        raise self.retry(exc=e, max_retries=1)