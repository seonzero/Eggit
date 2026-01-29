import logging
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from github import Github, GithubException
from celery.result import AsyncResult
from typing import List
from pydantic import BaseModel
from datetime import datetime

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
from app.worker import (
    task_deploy_chirpy, 
    task_deploy_docs, 
    celery_app
)

router = APIRouter()
logger = logging.getLogger(__name__)

# 레포지토리별 색상 매핑
REPOSITORY_COLORS = {
    "blog-a": "#3B82F6",  # 파란색
    "blog-b": "#10B981",  # 초록색
    "default": "#8B5CF6"  # 보라색 (기본)
}

@router.get("/check")
def check_blog_exists(
    user_id: int = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    target_user = current_user
    if user_id:
        target_user = db.query(User).filter(User.id == user_id).first()
        if not target_user:
            return {"exists": False}
    
    token = decrypt_token(current_user.github_access_token)
    try:
        g = Github(token)
        repo_name = f"{target_user.username}.github.io"
        try:
            g.get_user(target_user.username).get_repo(repo_name)
            return {"exists": True}
        except GithubException:
            return {"exists": False}
    except Exception:
        return {"exists": False}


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

##======================스키마 병합 오류 추후 옮길 것===========================

class BlogPostCreate(BaseModel):
    repository_name: str | None = None  # 레포지토리명 (예: "blog-a", "blog-b")
    title: str | None = None

class BlogPostResponse(BaseModel):
    id: int
    user_id: int
    repository_name: str | None
    title: str | None
    created_at: datetime

    class Config:
        from_attributes = True

class ActivityItem(BaseModel):
    date: str  # YYYY-MM-DD 형식
    color: str  # 색상 코드
    repository_name: str | None



##======================스키마 병합 오류 추후 옮길 것 여기까지===========================

@router.post("/post", response_model=BlogPostResponse)
async def create_blog_post(
    post: BlogPostCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    블로그 포스팅 기록 (GitHub API 연동 예정)
    """
    # TODO: GitHub API와 연동하여 실제 포스팅 유무 확인 및 퀘스트 처리
    # 현재는 DB 저장을 하지 않으므로 더미 응답 반환 (혹은 에러 처리가 필요할 수 있음)
    return BlogPostResponse(
        id=0,
        user_id=current_user.id,
        repository_name=post.repository_name,
        title=post.title,
        created_at=datetime.utcnow()
    )

@router.get("/activity", response_model=List[ActivityItem])
async def get_blog_activity(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    블로그 활동 내역 조회 (GitHub API 연동 예정)
    """
    # TODO: GitHub API를 사용하여 실제 활동 내역 조회
    return []
