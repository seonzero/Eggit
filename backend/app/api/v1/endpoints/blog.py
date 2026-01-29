import logging
import base64
from typing import List, Optional, Literal
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status, Query, Body, UploadFile, File, Form
from sqlalchemy.orm import Session
from celery.result import AsyncResult
from github import Github, GithubException
from pydantic import BaseModel
from typing import List
from pydantic import BaseModel
from datetime import datetime

from app.api.deps import get_current_user, get_db
from app.models.user import User
from app.core.security import decrypt_token
from app.services.ai.ai_posting_service import AiPostingService 
from app.worker import task_post_to_blog
# [Services]
from app.services.blog.blog_info_service import BlogInfoService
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
from app.schemas.blog import BlogPostItem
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
# 레포지토리별 색상 매핑
REPOSITORY_COLORS = {
    "blog-a": "#3B82F6", 
    "blog-b": "#10B981", 
    "default": "#8B5CF6" 
}


# ========================================================================
# 1. [Deploy] Blog Creation & Deployment (기존 기능 보존)
# ========================================================================

# 1. 메인 블로그 생성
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

    task = task_post_to_blog.delay(token, request.model_dump(), current_user.id)

    return AsyncTaskResponse(
        task_id=task.id,
        status="processing",
        message=f"Uploading post '{request.title}' to {request.blog_repo}..."
    )                                                                                                                                                                                                                                                                                       

@router.post("/upload/image")
async def upload_blog_image(
    repo_name: str = Form(...),
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user)
):
    """
    이미지를 GitHub 레포지토리의 assets/img/posts/ 폴더에 업로드
    """
    token = decrypt_token(current_user.github_access_token)
    g = Github(token)
    
    try:
        repo = g.get_repo(repo_name)
        content = await file.read()
        
        # 1. 파일 경로 설정 (assets/img/posts/오늘날짜-파일명)
        today_str = datetime.now().strftime("%Y/%m/%d")
        file_path = f"assets/img/posts/{today_str}/{file.filename}"
        
        # 2. GitHub에 파일 생성 (이미 존재하면 덮어쓰기 위해 SHA 확인로직 넣을 수 있으나 보통 파일명이 겹치지 않게 처리)
        commit_msg = f"Upload image: {file.filename} (via Eggit)"
        
        try:
            # 기존 파일 확인 (있으면 덮어쓰기)
            contents = repo.get_contents(file_path)
            repo.update_file(file_path, commit_msg, content, contents.sha)
        except:
            # 새 파일 생성
            repo.create_file(file_path, commit_msg, content)

        # 3. 프론트엔드가 기대하는 응답값 반환
        # Chirpy 테마는 도메인 상대 경로를 사용하므로 /assets/... 형태로 반환
        final_path = f"/{file_path}"
        
        # LQIP(미리보기용 저화질 이미지) 생성 로직은 복잡하므로 
        # 여기서는 원본을 base64로 간단히 처리하거나 생략 가능
        return {
            "path": final_path,
            "alt": file.filename.split('.')[0],
            "lqip": f"data:{file.content_type};base64,{base64.b64encode(content[:100]).decode()}" 
        }

    except Exception as e:
        logger.error(f"Image upload error: {e}")
        raise HTTPException(status_code=500, detail=f"GitHub 이미지 업로드 실패: {str(e)}")
    
# ========================================================================
# 3. [Activity] Activity Log & Stats (기존 기능 보존)
# ========================================================================


# [Step 1] 카테고리 목록 조회
@router.get("/categories", response_model=List[str])
async def get_blog_categories(
    repo: str = Query(..., description="Target Repo Name"),
    branch: str = Query(..., description="Target Branch"),
    theme: str = Query(..., description="Theme Type (chirpy | docs)"),
    current_user: User = Depends(get_current_user)
):
    """
    [독립적 탐색 1단계]
    블로그 테마에 따라 카테고리 목록을 추출하여 반환
    """
    token = decrypt_token(current_user.github_access_token)
    service = BlogInfoService(token)
    return await service.get_categories(repo, branch, theme)

# [Step 2] 포스트 목록 조회 (특정 카테고리 선택 시)
@router.get("/posts", response_model=List[BlogPostItem])
async def get_blog_posts(
    repo: str = Query(...),
    branch: str = Query(...),
    theme: str = Query(...),
    category: str = Query(..., description="Selected Category"),
    current_user: User = Depends(get_current_user)
):
    """
    [독립적 탐색 2단계]
    선택된 카테고리에 속한 포스트 목록 반환 (업데이트 모드용)
    """
    token = decrypt_token(current_user.github_access_token)
    service = BlogInfoService(token)
    return await service.get_posts_by_category(repo, branch, theme, category)


