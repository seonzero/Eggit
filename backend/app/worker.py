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

# [New] Gift 관련 임포트
from app.services.ai.gift_generator import GiftGeneratorService
from app.models.user import User
from app.models.gift import DailyGift
from app.core.security import decrypt_token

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
def task_post_to_blog(self, token: str, post_data_dict: dict, user_id: int):
    """
    [Async] 블로그 포스팅 업로드 + 대시보드 기록 + 퀘스트 완료
    [FIX v3 FINAL]
    1. 레포지토리 이름 및 브랜치 자동 보정 (유지)
    2. ✨ UPSERT 로직 추가: 파일 존재 여부를 먼저 확인하여 Create/Update 자동 분기
       -> 409 Conflict (파일 중복 생성 시도) 에러 원천 차단
    """
    try:
        req = FinalPostRequest(**post_data_dict)
        g = Github(token)
        
        # ---------------------------------------------------------
        # 1. 레포지토리 이름 강제 보정 (username 누락 방지)
        # ---------------------------------------------------------
        target_repo_name = req.blog_repo.strip()
        if "/" not in target_repo_name:
            auth_user = g.get_user() 
            target_repo_name = f"{auth_user.login}/{target_repo_name}"
        
        repo = g.get_repo(target_repo_name)

        # ---------------------------------------------------------
        # 2. 브랜치 자동 탐색 (Docs=gh-pages / Tech=default)
        # ---------------------------------------------------------
        target_branch = req.branch
        try:
            repo.get_branch(target_branch)
        except Exception:
            if req.theme_type == "docs":
                try:
                    repo.get_branch("gh-pages")
                    target_branch = "gh-pages"
                except:
                    target_branch = repo.default_branch
            else:
                target_branch = repo.default_branch
            logger.info(f"🔧 Branch Adjusted: '{req.branch}' -> '{target_branch}'")

        # ---------------------------------------------------------
        # 3. 컨텐츠 생성 및 파일 경로 확정
        # ---------------------------------------------------------
        builder = BlogPostBuilder(req)
        # Update 모드에서 기존 경로가 있으면 그걸 우선 사용
        if req.mode == 'update' and req.file_path:
            target_path = req.file_path
            _, content = builder.build()
        else:
            target_path, content = builder.build()

        commit_msg = f"[{req.mode.upper()}] {req.title} (via Eggit)"

        # ---------------------------------------------------------
        # 4. ✨ GitHub 파일 업로드 (Upsert: 조회 후 생성/수정 결정) [핵심 수정]
        # ---------------------------------------------------------
        try:
            # (1) 먼저 파일이 있는지 찔러봅니다.
            contents = repo.get_contents(target_path, ref=target_branch)
            
            # (2) 파일이 존재하면 -> 무조건 Update (덮어쓰기)
            # 프론트가 create로 보냈어도 파일이 있으면 update로 처리해야 409가 안 납니다.
            logger.info(f"📂 File exists at {target_path}. Overwriting...")
            repo.update_file(
                path=target_path, 
                message=commit_msg, 
                content=content, 
                sha=contents.sha,  # ✨ 핵심: 서버에 있는 최신 SHA 사용
                branch=target_branch
            )
            
        except GithubException as e:
            if e.status == 404:
                # (3) 파일이 없으면 -> Create
                logger.info(f"✨ File not found at {target_path}. Creating new...")
                repo.create_file(
                    path=target_path, 
                    message=commit_msg, 
                    content=content, 
                    branch=target_branch
                )
            else:
                # 404가 아닌 다른 에러는 진짜 문제이므로 throw
                raise e

        # ---------------------------------------------------------
        # 5. DB 기록 및 퀘스트 처리
        # ---------------------------------------------------------
        db = SessionLocal()
        try:
            username = target_repo_name.split("/")[0]
            
            if req.theme_type == "chirpy":
                slug = target_path.split("/")[-1].replace(".md", "")
                if "-" in slug and len(slug) > 11: slug = slug[11:] 
                post_url = f"https://{username}.github.io/posts/{slug}/"
            else:
                repo_only_name = target_repo_name.split("/")[-1]
                if target_path.endswith("index.md"):
                    path_part = target_path[:-8] 
                elif target_path.endswith(".md"):
                    path_part = target_path[:-3] + ".html" 
                else:
                    path_part = target_path
                post_url = f"https://{username}.github.io/{repo_only_name}/{path_part}"

            new_activity = BlogPost(
                user_id=user_id,
                title=req.title,
                category=req.category,
                repository_name=target_repo_name,
                theme_type=req.theme_type,
                post_url=post_url
            )
            db.add(new_activity)

            target_quest = QuestTitle.TECH_BLOG_CUSTOM if req.theme_type == "chirpy" else QuestTitle.PROJECT_DOC
            quest_result = quest_service.complete_quest_by_title(db, user_id=user_id, quest_title=target_quest)
            db.commit()

        except Exception as db_err:
            logger.error(f"⚠️ DB Post-Process Failed: {db_err}")
            db.rollback()
        finally:
            db.close()

        return {"status": "success", "path": target_path, "url": post_url}

    except Exception as e:
        logger.error(f"❌ Post Task Failed: {e}")
        if hasattr(e, 'data'):
            logger.error(f"Github API Error Data: {e.data}")
        raise self.retry(exc=e, max_retries=3, countdown=5)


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


# =================================================================
# 6. [Daily Gift] 선물 생성 워커 (개별 유저용)
# =================================================================
@celery_app.task(bind=True)
def task_generate_user_gift(self, user_id: int):
    """
    [Async] 특정 유저를 위한 데일리 선물(블로그 주제 + 퀴즈) 생성 및 DB 저장
    """
    db = SessionLocal()
    try:
        user = db.query(User).get(user_id)
        if not user or not user.github_access_token:
            logger.warning(f"User {user_id} not found or no token.")
            return

        token = decrypt_token(user.github_access_token)
        service = GiftGeneratorService(token=token)
        
        # Async 함수 실행 (AI 생성)
        try:
            loop = asyncio.get_event_loop()
        except RuntimeError:
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
            
        gift_content = loop.run_until_complete(service.generate_daily_gift(user.username, user.tech_stack))
        
        # DB 저장
        new_gift = DailyGift(
            user_id=user.id,
            content=gift_content,
            target_date=datetime.now().strftime("%Y-%m-%d"),
            is_opened=False,
            is_solved=False
        )
        db.add(new_gift)
        db.commit()
        logger.info(f"🎁 Gift generated for user {user.username}")
        
    except Exception as e:
        logger.error(f"❌ Gift Gen Failed for user {user_id}: {e}")
        db.rollback()
    finally:
        db.close()

# =================================================================
# 7. [Scheduler] 데일리 선물 생성 스케줄러 (전체 유저 대상)
# =================================================================
@celery_app.task(bind=True)
def task_schedule_daily_gifts(self):
    """
    매일 정해진 시간에 모든 활성 유저의 선물을 생성하는 트리거
    """
    db = SessionLocal()
    try:
        target_date = datetime.now().strftime("%Y-%m-%d")
        
        # 1. 활성 유저 조회
        users = db.query(User).filter(User.is_active == True).all()
        logger.info(f"⏰ Starting daily gift scheduling for {len(users)} users...")
        
        count = 0
        for user in users:
            # 2. 이미 오늘 선물이 있는지 확인 (중복 생성 방지)
            exists = db.query(DailyGift).filter(
                DailyGift.user_id == user.id,
                DailyGift.target_date == target_date
            ).first()
            
            if not exists:
                # 3. 개별 생성 태스크 호출 (병렬 처리)
                task_generate_user_gift.delay(user.id)
                count += 1
                
        logger.info(f"✅ Scheduled {count} gift generation tasks.")
        
    except Exception as e:
        logger.error(f"❌ Daily Gift Schedule Failed: {e}")
    finally:
        db.close()



# --- Celery Beat 설정 (주기적 실행) ---
from celery.schedules import crontab

celery_app.conf.beat_schedule = {
    "weekly-quest-cleanup": {
        "task": "app.worker.task_cleanup_old_quest_records",
        "schedule": crontab(hour=0, minute=0, day_of_week="monday"),
    },
# 2. [New] 데일리 선물 생성 (매일 18:00 KST = 09:00 UTC)
    "daily-gift-generation": {
        "task": "app.worker.task_schedule_daily_gifts",
        "schedule": crontab(hour=9, minute=0), # UTC 기준 09:00 -> KST 18:00
    },
}
