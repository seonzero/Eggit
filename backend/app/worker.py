from celery import Celery
from app.core.config import settings
from app.services.github_blog_service import BlogDeployService
from app.services.github_client import GithubClient
from app.services.ai_generator import BlogGenerator
from datetime import datetime, timedelta
import asyncio
import httpx

celery_app = Celery(
    "eggit_worker",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.CELERY_RESULT_BACKEND
)

celery_app.conf.update(
    task_serializer="json",
    result_serializer="json",
    accept_content=["json"],
)
@celery_app.task(bind=True)
def task_deploy_chirpy(self, token: str, repo_name: str, user_info: dict):
    """
    [Async] 메인 기술 블로그 배포 작업
    """
    try:
        service = BlogDeployService(user_token=token)
        service.deploy_chirpy_blog(repo_name, user_info)
        return {"status": "success", "repo": repo_name, "type": "chirpy"}
    except Exception as e:
        # 실패 시 로그를 남기고 에러 상태 반환
        print(f"❌ Chirpy Deploy Task Failed: {e}")
        # 필요하다면 DB에 '실패' 상태 업데이트 로직 추가
        raise self.retry(exc=e, countdown=10, max_retries=3)

@celery_app.task(bind=True)
def task_deploy_docs(self, token: str, target_repo: str, project_info: dict):
    """
    [Async] 문서 사이트 배포 작업
    """
    try:
        service = BlogDeployService(user_token=token)
        
        service.deploy_docs_site(target_repo, project_info)
        return {"status": "success", "repo": target_repo, "type": "docs"}
    except Exception as e:
        print(f"❌ Docs Deploy Task Failed: {e}")
        raise self.retry(exc=e, countdown=10, max_retries=3)
    #========================================================================== 

@celery_app.task(bind=True) 
def task_generate_blog_post(self, token: str, request_data: dict):
    # 1. 입력값 파싱 및 유효성 검사
    repo_url = request_data.get("target_repo")
    branch = request_data.get("branch", "main")
    period_days = request_data.get("period_days")

    if not repo_url:
        return {"status": "FAILURE", "error": "Target repository is required."}

    ALLOWED_PERIODS = {1, 3, 7}
    if period_days not in ALLOWED_PERIODS:
        return {
            "status": "FAILURE", 
            "error": f"Invalid period_days: {period_days}. Allowed values: {ALLOWED_PERIODS}"
        }

    async def run_async_logic():
        gh = GithubClient(token)
        try:
            # GithubClient를 통해 날짜 계산 및 데이터 수집
            start_date, end_date = await gh.calculate_date_range(
                repo_url, branch, int(period_days)
            )

            data = await gh.get_filtered_diffs(
                repo_url, branch, start_date, end_date
            )
            return data
            
        finally:
            await gh.close()

    try:
        data = asyncio.run(run_async_logic())

        return {
            "debug_mode": True,
            "project_structure": data.get("project_structure", ""),
            "pr_background": data.get("pr_background", ""),
            "documentation_context": data.get("documentation_context", ""),
            "change_summary": data.get("change_summary", []),
            "detailed_changes": data.get("detailed_changes", ""),
            "commit_diffs": data.get("detailed_changes", "")[:4000] 
        }

    except (httpx.ConnectTimeout, httpx.ReadTimeout, httpx.ConnectError, ConnectionError) as e:
        raise self.retry(exc=e, countdown=5, max_retries=3)
        
    except Exception as e:
        return {"status": "FAILURE", "error": f"Worker Error: {str(e)}"}