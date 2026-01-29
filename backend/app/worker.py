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
            
        # AI 결과 받아오기 (실패해도 배포는 진행되도록 None 처리 가능)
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
# 5. 주간 퀘스트 데이터 정리 워커 (Cleanup)
# =================================================================
@celery_app.task
def task_cleanup_old_quest_records():
    """
    매주 월요일 00:00에 실행
    - 데일리/위클리 퀘스트 완료 기록 중 30일(1개월)이 지난 기록을 삭제하여 DB 최적화
    - 'ONE_TIME' 방식이 아닌 것들만 선별삭제하며, 데이터 이력을 보존하기 위해 최근 1개월 데이터는 남겨둠
    """
    from app.db.session import SessionLocal
    from app.models.quest import Quest, UserQuest, QuestFrequency
    from datetime import datetime, timezone, timedelta
    
    db = SessionLocal()
    try:
        logger.info("🧹 Starting weekly quest cleanup (preserving last 30 days)...")
        
        # 1. 데일리/위클리 퀘스트 ID 목록 가져오기
        repeatable_quest_ids = [
            q.id for q in db.query(Quest.id).filter(
                Quest.frequency.in_([QuestFrequency.DAILY, QuestFrequency.WEEKLY])
            ).all()
        ]
        
        if not repeatable_quest_ids:
            return "No repeatable quests to cleanup."

        # 2. 한 달(30일) 전 기준점 계산
        thirty_days_ago = datetime.now(timezone.utc) - timedelta(days=30)

        # 3. 해당 퀘스트 중 기준점 이전의 기록만 삭제
        deleted_count = db.query(UserQuest).filter(
            UserQuest.quest_id.in_(repeatable_quest_ids),
            UserQuest.completed_at < thirty_days_ago
        ).delete(synchronize_session=False)
        
        db.commit()
        logger.info(f"✅ Cleanup complete: Deleted {deleted_count} records older than 30 days.")
        return f"Successfully deleted {deleted_count} records."
        
    except Exception as e:
        logger.error(f"❌ Cleanup Task Failed: {e}")
        db.rollback()
        return str(e)
    finally:
        db.close()

# --- Celery Beat 설정 (주기적 실행) ---
from celery.schedules import crontab

celery_app.conf.beat_schedule = {
    "weekly-quest-cleanup": {
        "task": "app.worker.task_cleanup_old_quest_records",
        "schedule": crontab(hour=0, minute=0, day_of_week="monday"),
    },
}