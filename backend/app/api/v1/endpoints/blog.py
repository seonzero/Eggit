import logging
from typing import List, Optional, Literal
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status, Query, Body
from sqlalchemy.orm import Session
from celery.result import AsyncResult
from github import Github, GithubException
from pydantic import BaseModel

from app.api.deps import get_current_user, get_db
from app.models.user import User
from app.models.blog_post import BlogPost
from app.core.security import decrypt_token
from app.services.ai.ai_posting_service import AiPostingService 
from app.worker import task_post_to_blog
# [Services]
from app.services.blog_info_service import BlogInfoService
from app.schemas.blog import FinalPostRequest, AsyncTaskResponse # FinalPostRequest 임포트 확인
# [Workers]
from app.worker import (
    task_deploy_chirpy, 
    task_deploy_docs, 
    celery_app
)

# [Schemas]
# schemas/blog.py에 정의된 스키마들 임포트
from app.schemas.blog import (
    # Deploy related
    BlogCreateMain, 
    BlogCreateDocs, 
    BlogDeployResponse, 
    ChirpyThemeSettings,
    DocsThemeSettings,
    AsyncTaskResponse,
    GenerateContentRequest,     # <--- 추가
    GeneratedContentResponse,    # <--- 추가
    # Manage related (New)
    BlogRepoInfo, 
    BlogStructureResponse, 
    PostContentResponse
)

# ========================================================================
# [Temporary Schemas for Activity Log]
# Ideally, move these to app/schemas/blog.py
# ========================================================================
class BlogPostCreate(BaseModel):
    repository_name: str | None = None
    title: str | None = None

class BlogPostResponseSchema(BaseModel): # Renamed to avoid conflict if imported
    id: int
    user_id: int
    repository_name: str | None
    title: str | None
    created_at: datetime
    class Config: from_attributes = True

class ActivityItem(BaseModel):
    date: str
    color: str
    repository_name: str | None
# ========================================================================


router = APIRouter()
logger = logging.getLogger(__name__)


# Repository Color Mapping for Activity Log
REPOSITORY_COLORS = {
    "blog-a": "#3B82F6", 
    "blog-b": "#10B981", 
    "default": "#8B5CF6" 
}


# ========================================================================
# 1. [Deploy] Blog Creation & Deployment (기존 기능 보존)
# ========================================================================

@router.post("/main", response_model=BlogDeployResponse, status_code=status.HTTP_202_ACCEPTED)
def deploy_main_blog(
    request: BlogCreateMain,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Deploy Main Blog (Chirpy Theme)"""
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
            if e.status != 422: # Ignore if repo already exists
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


@router.post("/docs", response_model=BlogDeployResponse, status_code=status.HTTP_202_ACCEPTED)
def deploy_docs_site(
    request: BlogCreateDocs,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Deploy Documentation Site (Docs Theme)"""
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


@router.get("/tasks/{task_id}")
def get_task_status(task_id: str):
    """Check Async Task Status"""
    task_result = AsyncResult(task_id, app=celery_app)
    response = {"task_id": task_id, "status": task_result.state}
    if task_result.state == 'SUCCESS':
        response["result"] = task_result.result
    elif task_result.state == 'FAILURE':
        response["error"] = str(task_result.info)
    return response


# ========================================================================
# 2. [Manage] Blog Discovery & Content Management (신규 추가 기능)
# ========================================================================

@router.get("/blogs", response_model=List[BlogRepoInfo])
async def get_blogs(current_user: User = Depends(get_current_user)):
    """Discover user's blogs (github.io or gh-pages branches)"""
    token = decrypt_token(current_user.github_access_token)
    service = BlogInfoService(token)
    return await service.get_my_blog_repos()


@router.get("/blogs/structure", response_model=BlogStructureResponse)
async def get_blog_structure(
    repo: str = Query(..., description="Target Repo Name"),
    branch: str = Query(..., description="Target Branch"),
    theme: str = Query("chirpy", description="Theme Type"),
    current_user: User = Depends(get_current_user)
):
    """Get categories and posts structure for a selected blog"""
    token = decrypt_token(current_user.github_access_token)
    service = BlogInfoService(token)
    return await service.get_blog_structure(repo, branch, theme)


@router.get("/blogs/post", response_model=PostContentResponse)
async def get_post_content(
    repo: str = Query(...),
    path: str = Query(...),
    branch: str = Query(...),
    current_user: User = Depends(get_current_user)
):
    """Fetch raw markdown content and SHA for editing"""
    token = decrypt_token(current_user.github_access_token)
    
    # Direct usage of GithubClient + Httpx for raw content fetch
    import httpx
    import base64
    
    url = f"https://api.github.com/repos/{repo}/contents/{path}?ref={branch}"
    async with httpx.AsyncClient(headers={"Authorization": f"token {token}"}) as ac:
        resp = await ac.get(url)
        if resp.status_code != 200:
            raise HTTPException(status_code=404, detail="File not found")
        
        data = resp.json()
        content = base64.b64decode(data['content']).decode('utf-8')
        
        return PostContentResponse(content=content, sha=data['sha'])

# [AI Generate Endpoint]
@router.post("/generate", response_model=GeneratedContentResponse)
async def generate_draft(
    request: GenerateContentRequest,
    current_user: User = Depends(get_current_user)
):
    """AI를 이용한 블로그 초안 생성"""
    token = decrypt_token(current_user.github_access_token)
    service = AiPostingService(token)
    return await service.generate_post(request.model_dump())

@router.post("/upload", response_model=AsyncTaskResponse)
def upload_post(
    request: FinalPostRequest,
    current_user: User = Depends(get_current_user)
):
    """
    [Final Step] 작성/수정된 글을 GitHub에 업로드 (Async)
    """
    token = decrypt_token(current_user.github_access_token)
    
    # Celery Task 실행
    # Pydantic 모델을 dict로 변환하여 전달
    task = task_post_to_blog.delay(token, request.model_dump())
    
    return AsyncTaskResponse(
        task_id=task.id,
        status="processing",
        message=f"Uploading post '{request.title}' to {request.blog_repo}..."
    )

# ========================================================================
# 3. [Activity] Activity Log & Stats (기존 기능 보존)
# ========================================================================

@router.post("/post", response_model=BlogPostResponseSchema)
async def log_blog_post(
    post: BlogPostCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    [Log Activity] Manually log a blog post activity
    (Used for tracking stats, independent of actual file upload)
    """
    blog_post = BlogPost(
        user_id=current_user.id,
        repository_name=post.repository_name,
        title=post.title
    )
    db.add(blog_post)
    db.commit()
    db.refresh(blog_post)
    return blog_post


@router.get("/activity", response_model=List[ActivityItem])
async def get_blog_activity(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get contribution graph (grass) data"""
    posts = db.query(BlogPost).filter(BlogPost.user_id == current_user.id).all()
    
    activity_items = []
    for post in posts:
        date_str = post.created_at.strftime("%Y-%m-%d")
        repo_name = post.repository_name or "default"
        
        # Simple mapping for colors
        short_name = repo_name.split('/')[-1] if '/' in repo_name else repo_name
        color = REPOSITORY_COLORS.get(short_name, REPOSITORY_COLORS["default"])
        
        activity_items.append(ActivityItem(
            date=date_str,
            color=color,
            repository_name=post.repository_name
        ))
    
    return activity_items


