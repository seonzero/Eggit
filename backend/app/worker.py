from celery import Celery
from app.core.config import settings
from app.services.github_blog_service import BlogDeployService
from app.services.github_client import GithubClient
from app.services.ai_generator import BlogGenerator
from datetime import datetime, timedelta
import asyncio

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
    

@celery_app.task(bind=True)
def task_generate_blog_post(self, token: str, request_data: dict):
    """
    [Async] AI 블로그 포스팅 뼈대 생성 작업 (Template 1)
    """
    try:
        # Celery 환경에서 안전한 이벤트 루프 생성
        try:
            loop = asyncio.get_event_loop()
        except RuntimeError:
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)

        gh_client = GithubClient(token)

        repo_url = request_data["target_repo"]
        branch = request_data.get("branch", "main")

        req_start = datetime.fromisoformat(request_data["start_date"])
        req_end = datetime.fromisoformat(request_data["end_date"])
        duration = req_end - req_start

        async def fetch_and_analyze():
            try:
                # 1. Auto Anchoring
                owner, repo = gh_client._parse_repo_url(repo_url)
                full_name = f"{owner}/{repo}"

                latest_commit_date = await gh_client.get_latest_commit_date(
                    full_name, branch
                )

                final_start, final_end = req_start, req_end
                if latest_commit_date and latest_commit_date < req_end:
                    final_end = latest_commit_date
                    final_start = final_end - duration

                # 2. GitHub 데이터 수집
                context_data = await gh_client.get_filtered_diffs(
                    repo_url, branch, final_start, final_end
                )

                # 🔥 핵심: commit_diffs 생성
                commit_diffs = context_data.get("detailed_changes", "")
                if isinstance(commit_diffs, list):
                    commit_diffs = "\n".join(commit_diffs)

                return {
                    "debug_mode": True,

                    # === Frontend Tabs 대응 ===
                    "project_structure": context_data.get("project_structure"),
                    "pr_background": context_data.get("pr_background"),

                    # 요약
                    "change_summary": context_data.get("change_summary"),

                    # 🔥 Diff 탭에서 사용
                    "commit_diffs": commit_diffs[:4000],

                    # Raw fallback / 디버깅용
                    "detailed_changes": commit_diffs[:4000],
                }

            finally:
                await gh_client.close()

        result_data = loop.run_until_complete(fetch_and_analyze())

        # Pydantic 대응
        if hasattr(result_data, "dict"):
            return result_data.dict()

        return result_data

    except Exception as e:
        print(f"❌ Blog Generation Task Failed: {e}")
        raise self.retry(exc=e, countdown=5, max_retries=2)