import asyncio
import logging
from datetime import datetime
from celery import Celery
from app.core.config import settings
from celery.utils.log import get_task_logger

# 서비스 임포트
from app.services.blog.github_blog_service import BlogDeployService
from app.services.github.github_client import GithubClient
from app.services.github.github_context_builder import GithubContextBuilder
from app.services.ai.ai_docs_site_generator import AiDocsBlogGenerator  # AI 서비스
from app.services.blog.blog_post_builder import BlogPostBuilder
from app.schemas.blog import FinalPostRequest
from github import Github, GithubException
from app.db.session import SessionLocal  # DB 세션 생성용
from app.models.dashboard import BlogPost     # 대시보드 로그 모델
from app.models.quest import QuestTitle        # 퀘스트 타이틀 Enum
from app.services import quest_service         # 퀘스트 처리 서비스

# 로거 설정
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
    """
    logger.info(f"🚀 Starting Docs Deployment for: {target_repo}")

    async def generate_ai_content():
        # 1. 데이터 수집
        builder = GithubContextBuilder(token, target_repo)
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
        try:
            loop = asyncio.get_event_loop()
        except RuntimeError:
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
            
        docs_structure = None

        try:
            docs_structure = loop.run_until_complete(generate_ai_content())
            if docs_structure and "root_structure" in docs_structure:
                logger.info(f"✅ AI Generated {len(docs_structure['root_structure'])} categories.")
            else:
                logger.warning("⚠️ AI structure generation returned empty.")
        except Exception as ai_error:
            logger.error(f"❌ AI Generation skipped due to error: {ai_error}")

        # 3. 파일 생성 및 배포
        service = BlogDeployService(user_token=token)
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
# 5. AI 포스팅용 워커 (수정됨: Docs URL 로직 개선)
# =================================================================
@celery_app.task(bind=True)
def task_post_to_blog(self, token: str, post_data_dict: dict, user_id: int):
    """
    [Async] 블로그 포스팅 업로드 + 대시보드 기록 + 퀘스트 완료
    """
    try:
        req = FinalPostRequest(**post_data_dict)
        g = Github(token)
        repo = g.get_repo(req.blog_repo)
        builder = BlogPostBuilder(req)
        
        # 1. 파일 경로 및 컨텐츠 생성
        if req.mode == 'update' and req.file_path:
            target_path = req.file_path
            _, content = builder.build()
        else:
            target_path, content = builder.build()

        commit_msg = f"[{req.mode.upper()}] {req.title} (via Eggit)"

        # 2. GitHub API 호출 (실제 업로드)
        if req.mode == 'create':
            repo.create_file(path=target_path, message=commit_msg, content=content, branch=req.branch)
        else:
            repo.update_file(path=target_path, message=commit_msg, content=content, sha=req.original_sha, branch=req.branch)

        # 3. [성공 시점] 후속 작업 (DB 기록 및 퀘스트)
        db = SessionLocal()
        try:
            # A. 대시보드 기록 (BlogPost 모델 저장)
            username = req.blog_repo.split("/")[0]
            
            if req.theme_type == "chirpy":
                # [Chirpy Logic]
                # posts/YYYY-MM-DD-title.md -> posts/title/
                slug = target_path.split("/")[-1].replace(".md", "")
                if "-" in slug and len(slug) > 11: slug = slug[11:] 
                post_url = f"https://{username}.github.io/posts/{slug}/"
            
            else:
                # [Docs Logic] - 개선된 URL 생성 로직
                # Docs 예시 1 (일반): .../repo-name/docs/guide/auth.html
                # Docs 예시 2 (인덱스): .../repo-name/docs/guide/
                
                repo_only_name = req.blog_repo.split("/")[-1]
                
                # 1. index.md 인 경우 -> 디렉토리 메인 페이지 (Trailing Slash)
                if target_path.endswith("index.md"):
                    # 예: docs/usage-guide/index.md -> docs/usage-guide/
                    path_part = target_path[:-8] # "index.md" (8글자) 제거
                
                # 2. 일반 .md 파일인 경우 -> .html 확장자로 변환
                elif target_path.endswith(".md"):
                    # 예: docs/usage-guide/user-authentication.md -> docs/usage-guide/user-authentication.html
                    path_part = target_path[:-3] + ".html" # 끝의 .md(3글자) 제거 후 .html 붙임
                
                else:
                    # 예외: md 파일이 아닌 경우 그대로 유지
                    path_part = target_path

                post_url = f"https://{username}.github.io/{repo_only_name}/{path_part}"

            new_activity = BlogPost(
                user_id=user_id,
                title=req.title,
                category=req.category,
                repository_name=req.blog_repo,
                theme_type=req.theme_type,
                post_url=post_url
            )
            db.add(new_activity)

            # B. 퀘스트 완료 처리
            target_quest = QuestTitle.TECH_BLOG_CUSTOM if req.theme_type == "chirpy" else QuestTitle.PROJECT_DOC
            
            quest_result = quest_service.complete_quest_by_title(
                db, 
                user_id=user_id, 
                quest_title=target_quest
            )

            db.commit()
            logger.info(f"✅ Activity Logged & Quest '{target_quest}' processed for User {user_id}")

        except Exception as db_err:
            logger.error(f"⚠️ DB Post-Process Failed: {db_err}")
            db.rollback()
        finally:
            db.close()

        return {
            "status": "success",
            "path": target_path,
            "url": post_url
        }

    except Exception as e:
        logger.error(f"❌ Post Task Failed: {e}")
        raise self.retry(exc=e, max_retries=3, countdown=5)


# =================================================================
# 6. 주간 퀘스트 데이터 정리 워커 (Cleanup)
# =================================================================
@celery_app.task
def task_cleanup_old_quest_records():
    """
    매주 월요일 00:00에 실행
    - 데일리/위클리 퀘스트 완료 기록 중 30일(1개월)이 지난 기록을 삭제하여 DB 최적화
    """
    from app.db.session import SessionLocal
    from app.models.quest import Quest, UserQuest, QuestFrequency
    from datetime import datetime, timezone, timedelta
    
    db = SessionLocal()
    try:
        logger.info("🧹 Starting weekly quest cleanup (preserving last 30 days)...")
        
        repeatable_quest_ids = [
            q.id for q in db.query(Quest.id).filter(
                Quest.frequency.in_([QuestFrequency.DAILY, QuestFrequency.WEEKLY])
            ).all()
        ]
        
        if not repeatable_quest_ids:
            return "No repeatable quests to cleanup."

        thirty_days_ago = datetime.now(timezone.utc) - timedelta(days=30)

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