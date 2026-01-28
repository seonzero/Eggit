import asyncio
import logging
from datetime import datetime
from celery import Celery
from app.core.config import settings
from celery.utils.log import get_task_logger
# 서비스 임포트
from app.services.github_blog_service import BlogDeployService
from app.services.github_client import GithubClient
from app.services.github_context_builder import GithubContextBuilder
from app.services.ai.ai_docs_site_generator import AiDocsBlogGenerator  # AI 서비스
from app.services.blog_post_builder import BlogPostBuilder
from app.schemas.blog import FinalPostRequest
from github import Github, GithubException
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
def task_post_to_blog(self, token: str, post_data_dict: dict):
    """
    [Async] 블로그 포스팅 업로드 (Create / Update)
    """
    try:
        # 1. Pydantic 모델로 변환 (유효성 검사 및 객체 접근 편리함)
        req = FinalPostRequest(**post_data_dict)
        
        g = Github(token)
        repo = g.get_repo(req.blog_repo)
        
        # 2. Builder를 통해 경로 및 최종 컨텐츠 생성
        builder = BlogPostBuilder(req)
        
        # Update 모드이면서 기존 파일 경로가 있다면 유지
        # (단, 제목이 바뀌었을 때 파일명도 바꿀지 여부는 정책 결정 필요. 여기선 기존 경로 유지)
        if req.mode == 'update' and req.file_path:
            target_path = req.file_path
            # 내용은 메타데이터 변경 등이 있을 수 있으므로 재생성
            _, content = builder.build()
        else:
            # Create 모드이거나 경로 정보가 없으면 새로 생성
            target_path, content = builder.build()

        commit_msg = f"[{req.mode.upper()}] {req.title} (via Eggit)"

        # 3. GitHub API 호출
        if req.mode == 'create':
            try:
                repo.create_file(
                    path=target_path,
                    message=commit_msg,
                    content=content,
                    branch=req.branch
                )
            except GithubException as e:
                if e.status == 422:
                    raise Exception(f"파일이 이미 존재합니다: {target_path}")
                raise e
                
        elif req.mode == 'update':
            sha = req.original_sha
            if not sha:
                # SHA가 없으면 파일 조회해서 가져오기 (Fail-safe)
                try:
                    remote_file = repo.get_contents(target_path, ref=req.branch)
                    sha = remote_file.sha
                except:
                    raise Exception("수정할 원본 파일을 찾을 수 없습니다.")
            
            repo.update_file(
                path=target_path,
                message=commit_msg,
                content=content,
                sha=sha,
                branch=req.branch
            )

        return {
            "status": "success",
            "mode": req.mode,
            "path": target_path,
            "url": f"https://github.com/{req.blog_repo}/blob/{req.branch}/{target_path}"
        }

    except Exception as e:
        logger.error(f"❌ Post Task Failed: {e}")
        # Pydantic ValidationError 등의 상세 내용을 위해 str(e) 포함
        raise self.retry(exc=e, max_retries=3, countdown=5)