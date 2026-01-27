import logging
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from github import Github, GithubException
from celery.result import AsyncResult

from app.api.deps import get_current_user, get_db
from app.models.user import User
from app.schemas.blog import (
    BlogCreateMain, 
    BlogCreateDocs, 
    BlogDeployResponse, 
    ChirpyThemeSettings,
    DocsThemeSettings,
    AsyncTaskResponse
)
from app.core.security import decrypt_token

# [Fix] 없는 task 임포트 제거
from app.worker import (
    task_deploy_chirpy, 
    task_deploy_docs, 
    celery_app
)

router = APIRouter()
logger = logging.getLogger(__name__)

# 1. 메인 블로그 생성
@router.post("/main", response_model=BlogDeployResponse, status_code=status.HTTP_202_ACCEPTED)
def deploy_main_blog(
    request: BlogCreateMain,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    user_token = decrypt_token(current_user.github_access_token)
    try:
        g = Github(user_token)
        github_user = g.get_user()
        username = github_user.login
        repo_name = f"{username}.github.io"

        try:
            repo_desc = request.blog_tagline or "Tech blog powered by Eggit"
            github_user.create_repo(
                name=repo_name,
                description=repo_desc,
                auto_init=False,
                homepage=f"https://{repo_name}"
            )
        except GithubException as e:
            if e.status != 422:
                raise HTTPException(status_code=500, detail=f"GitHub Error: {e.data.get('message')}")

        theme_data = request.theme_settings.model_dump() if request.theme_settings else ChirpyThemeSettings().model_dump()

        user_info = {
            "github_username": username,
            "blog_title": request.blog_title,
            "blog_tagline": request.blog_tagline,
            "description": request.description,
            "email": request.author_email or github_user.email,
            "author_name": request.author_name or github_user.name or username,
            "theme_settings": theme_data
        }

        task = task_deploy_chirpy.delay(user_token, repo_name, user_info)

        return BlogDeployResponse(
            task_id=task.id,
            status="processing",
            message=f"Deployment started for {repo_name}.",
            result_url=f"https://{username}.github.io"
        )
    except Exception as e:
        logger.error(f"Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# 2. 문서 사이트 생성
@router.post("/docs", response_model=BlogDeployResponse, status_code=status.HTTP_202_ACCEPTED)
def deploy_docs_site(
    request: BlogCreateDocs,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    user_token = decrypt_token(current_user.github_access_token)
    theme_data = request.theme_settings.model_dump() if request.theme_settings else DocsThemeSettings().model_dump()

    project_info = {
        "project_name": request.project_name,
        "description": request.description,
        "theme_settings": theme_data
    }

    try:
        task = task_deploy_docs.delay(user_token, request.target_repo, project_info)
        return BlogDeployResponse(
            task_id=task.id,
            status="processing",
            message=f"Deployment started for {request.target_repo}.",
            result_url=""
        )
    except Exception as e:
        logger.error(f"Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    

# 3. 작업 상태 조회
@router.get("/tasks/{task_id}")
def get_task_status(task_id: str):
    task_result = AsyncResult(task_id, app=celery_app)
    response = {"task_id": task_id, "status": task_result.state}
    if task_result.state == 'SUCCESS':
        response["result"] = task_result.result
    elif task_result.state == 'FAILURE':
        response["error"] = str(task_result.info)
    return response