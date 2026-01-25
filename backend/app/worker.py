from celery import Celery
from app.core.config import settings
from app.services.github_blog_service import BlogDeployService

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