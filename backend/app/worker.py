# app/worker.py

import asyncio
import logging
import traceback
from datetime import datetime
from celery import Celery
from celery.schedules import crontab # [Fix] 최상단으로 이동하여 NameError 방지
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
from app.services.ai.ai_posting_service import AiPostingService # 임포트 추가
from app.services.ai.docs_generator import DocsGeneratorService

# [New] Gift 관련 임포트
from app.services.ai.gift_generator import GiftGeneratorService
from app.models.user import User
from app.models.gift import DailyGift
from app.core.security import decrypt_token
from app.services.gift_service_logic import run_gift_generation_sync

# Celery 워커 환경에 최적화된 로거 설정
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
    timezone='Asia/Seoul', 
    enable_utc=False, # 서버 시간을 UTC로 강제 변환하지 않고 Local Time존중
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
        # 비동기 로직 실행 (Context 수집 + AI 생성)
        try:
            loop = asyncio.get_event_loop()
        except RuntimeError:
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
            
        # AI 결과 받아오기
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
# 5. AI 포스팅용 워커 
# =================================================================
@celery_app.task(bind=True)
def task_post_to_blog(self, token: str, post_data_dict: dict, user_id: int):
    """
    [Async] 블로그 포스팅 업로드 + 대시보드 기록 + 퀘스트 완료
    """
    try:
        req = FinalPostRequest(**post_data_dict)
        g = Github(token)
        
        target_repo_name = req.blog_repo.strip()
        if "/" not in target_repo_name:
            auth_user = g.get_user() 
            target_repo_name = f"{auth_user.login}/{target_repo_name}"
        
        repo = g.get_repo(target_repo_name)
        target_branch = req.branch
        
        # 브랜치 보정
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

        builder = BlogPostBuilder(req)
        if req.mode == 'update' and req.file_path:
            target_path = req.file_path
            _, content = builder.build()
        else:
            target_path, content = builder.build()

        commit_msg = f"[{req.mode.upper()}] {req.title} (via Eggit)"

        # Upsert Logic
        try:
            contents = repo.get_contents(target_path, ref=target_branch)
            logger.info(f"📂 File exists at {target_path}. Overwriting...")
            repo.update_file(
                path=target_path, 
                message=commit_msg, 
                content=content, 
                sha=contents.sha,
                branch=target_branch
            )
        except GithubException as e:
            if e.status == 404:
                logger.info(f"✨ File not found at {target_path}. Creating new...")
                repo.create_file(
                    path=target_path, 
                    message=commit_msg, 
                    content=content, 
                    branch=target_branch
                )
            else:
                raise e

        # DB Record
        db = SessionLocal()
        try:
            username = target_repo_name.split("/")[0]
            if req.theme_type == "chirpy":
                slug = target_path.split("/")[-1].replace(".md", "")
                if "-" in slug and len(slug) > 11: slug = slug[11:] 
                post_url = f"https://{username}.github.io/posts/{slug}/"
            else:
                repo_only_name = target_repo_name.split("/")[-1]
                path_part = target_path[:-3] + ".html" if target_path.endswith(".md") else target_path
                if target_path.endswith("index.md"): path_part = target_path[:-8]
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
# 6. [Daily Gift] 선물 생성 워커
# =================================================================
@celery_app.task(bind=True)
def task_generate_user_gift(self, user_id: int):
    try:
        run_gift_generation_sync(user_id)
    except Exception as e:
        logger.error(f"❌ Worker Gift Task Failed: {e}")

@celery_app.task(bind=True)
def task_schedule_daily_gifts(self):
    db = SessionLocal()
    try:
        target_date = datetime.now().strftime("%Y-%m-%d")
        users = db.query(User).filter(User.is_active == True).all()
        logger.info(f"⏰ Starting daily gift scheduling for {len(users)} users...")
        
        count = 0
        for user in users:
            exists = db.query(DailyGift).filter(
                DailyGift.user_id == user.id,
                DailyGift.target_date == target_date
            ).first()
            if not exists:
                task_generate_user_gift.delay(user.id)
                count += 1
        logger.info(f"✅ Scheduled {count} gift generation tasks.")
        
    except Exception as e:
        logger.error(f"❌ Daily Gift Schedule Failed: {e}")
    finally:
        db.close()


# =================================================================
# 8. AI 통합 생성 워커 (Router 역할)
# =================================================================
@celery_app.task(bind=True)
def task_generate_draft(self, token: str, request_data: dict):
    """
    [Async] AI 통합 작업 처리 워커
    - 'tech_blog': 기술 블로그 포스팅 생성
    - 'docs_copilot': 문서 내용 생성 (Generate Content)
    - 'docs_recommend': 소스 파일 추천 (Recommend Sources)
    """
    req_type = request_data.get('type') or request_data.get('template_type') or 'tech_blog'
    repo_target = request_data.get('repo_name') or request_data.get('source_repo')
    
    logger.info(f"🤖 [Worker] Starting AI Task ({req_type}) for: {repo_target}")

    try:
        try:
            loop = asyncio.get_event_loop()
        except RuntimeError:
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)

        async def run_dispatch():
            # -----------------------------------------------------
            # [Case 1] Docs Content Generation
            # -----------------------------------------------------
            if req_type == 'docs_copilot':
                service = DocsGeneratorService(token=token)
                markdown_result = await service.generate_content(
                    repo_name=repo_target,
                    branch=request_data.get('branch', 'main'),
                    doc_path=request_data.get('doc_path', 'new_doc.md'),
                    reference_files=request_data.get('reference_files', []),
                    user_prompt=request_data.get('user_prompt', '')
                )
                return {
                    "task_type": "docs_copilot",
                    "markdown_template": markdown_result
                }

            # -----------------------------------------------------
            # [Case 2] Docs Source Recommendation
            # -----------------------------------------------------
            elif req_type == 'docs_recommend':
                service = DocsGeneratorService(token=token)
                files = await service.recommend_related_files(
                    repo_name=repo_target,
                    branch=request_data.get('branch', 'main'),
                    # [Fix] 서비스 메서드 시그니처 일치 (doc_title, doc_context)
                    doc_title=request_data.get('doc_title', ''),
                    doc_context=request_data.get('doc_context', '')
                )
                
                # [Safety] JSON 직렬화를 위해 Pydantic 모델을 dict로 변환
                safe_files = files
                if isinstance(files, list) and len(files) > 0 and hasattr(files[0], 'model_dump'):
                    safe_files = [f.model_dump(mode='json') for f in files]

                return {
                    "task_type": "docs_recommend",
                    "recommendations": safe_files
                }

            # -----------------------------------------------------
            # [Case 3] Tech Blog Posting
            # -----------------------------------------------------
            else:
                service = AiPostingService(token)
                result = await service.generate_post(request_data)
                # [Fix] 딕셔너리 병합 문법 수정 & Pydantic v2 호환성
                return { "task_type": "tech_blog", **result.model_dump(mode='json') }

        result_data = loop.run_until_complete(run_dispatch())
        return result_data

    except Exception as e:
        # [Fix] 복잡한 update_state 제거. 단순 raise로 Celery 기본 동작 유도.
        error_msg = f"❌ [AI Task Failed] {str(e)}"
        logger.error(error_msg)
        logger.error(traceback.format_exc())
        raise e
    
# --- Celery Beat Schedule ---
celery_app.conf.beat_schedule = {
    "weekly-quest-cleanup": {
        "task": "app.worker.task_cleanup_old_quest_records",
        "schedule": crontab(hour=0, minute=0, day_of_week="monday"),
    },
    "daily-gift-generation": {
        "task": "app.worker.task_schedule_daily_gifts",
        "schedule": crontab(hour=17, minute=30), 
    },
}