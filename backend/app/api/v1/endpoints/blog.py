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
## 병합 오류 발생 임시 조치함 추후 스키마로 따로 옮길 것
from sqlalchemy import func
from app.api.deps import get_db, get_current_user
from app.models.user import User
from app.models.blog_post import BlogPost
from datetime import datetime, timedelta
from pydantic import BaseModel
from typing import List
## ===============================================


router = APIRouter()
logger = logging.getLogger(__name__)


# 레포지토리별 색상 매핑 (특정 레포 커스텀용)
REPOSITORY_COLORS = {
    "blog-a": "#3B82F6",  # 파란색
    "blog-b": "#10B981",  # 초록색
}

# 자동 색상 할당을 위한 팔레트
COLOR_PALETTE = [
    "#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", 
    "#EC4899", "#06B6D4", "#84CC16", "#6366F1", "#F97316"
]

def get_repo_color(repo_name: str | None) -> str:
    if not repo_name:
        return "#94A3B8" # Gray
    
    repo_lower = repo_name.lower()
    # 1. 특정 매핑 확인
    for key, color in REPOSITORY_COLORS.items():
        if key in repo_lower:
            return color
            
    # 2. 해시값을 기반으로 팔레트에서 선택 (일관된 색상 유지)
    import hashlib
    hash_val = int(hashlib.md5(repo_lower.encode()).hexdigest(), 16)
    return COLOR_PALETTE[hash_val % len(COLOR_PALETTE)]

## ========================================================================
# 블로그 관련 엔드포인트
## ========================================================================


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


# 4. 레포지토리 목록 조회 (Satisfies PostingSettings.jsx)
@router.get("/repositories")
def get_blog_repositories(
    current_user: User = Depends(get_current_user)
):
    user_token = decrypt_token(current_user.github_access_token)
    try:
        g = Github(user_token)
        user = g.get_user()
        repos = user.get_repos(type='owner', sort='updated', direction='desc')
        
        repo_list = []
        for repo in repos[:50]:
            repo_list.append({
                "id": str(repo.id),
                "name": repo.name,
                "full_name": repo.full_name
            })
        return {"repositories": repo_list}
    except Exception as e:
        logger.error(f"Error fetching repos: {e}")
        return {"repositories": []}


# 5. 커밋 히스토리 조회 (Satisfies PostingSettings.jsx)
@router.get("/commits")
def get_repo_commits(
    repository: str,  # repo ID or name
    period: str = "1w",
    current_user: User = Depends(get_current_user)
):
    user_token = decrypt_token(current_user.github_access_token)
    try:
        g = Github(user_token)
        # repository가 숫자로만 되어 있으면 ID로 판단
        if repository.isdigit():
            repo = g.get_repo(int(repository))
        else:
            repo = g.get_repo(repository)
            
        # 기간 설정
        since = datetime.now()
        if period == "1d": since -= timedelta(days=1)
        elif period == "1w": since -= timedelta(days=7)
        elif period == "1m": since -= timedelta(days=30)
        
        commits = repo.get_commits(since=since)
        
        commit_list = []
        for c in commits[:20]:
            commit_list.append({
                "hash": c.sha[:7],
                "message": c.commit.message,
                "date": c.commit.author.date.strftime("%Y-%m-%d %H:%M")
            })
        return {"commits": commit_list}
    except Exception as e:
        logger.error(f"Error fetching commits: {e}")
        return {"commits": []}


##======================스키마 병합 오류 추후 옮길 것===========================

class BlogPostCreate(BaseModel):
    repository_name: str | None = None  # 레포지토리명 또는 ID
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
    블로그 포스팅 기록 생성
    - 프론트엔드에서 블로그 포스팅 버튼을 눌렀을 때 호출
    - repository_name: 레포지토리명 또는 ID
    """
    # 레포지토리 ID인 경우 이름을 가져오기 위해 GitHub API 활용
    final_repo_name = post.repository_name
    if post.repository_name and post.repository_name.isdigit():
        try:
            user_token = decrypt_token(current_user.github_access_token)
            g = Github(user_token)
            repo = g.get_repo(int(post.repository_name))
            final_repo_name = repo.name
        except:
            pass # 실패 시 그냥 ID 그대로 사용

    blog_post = BlogPost(
        user_id=current_user.id,
        repository_name=final_repo_name,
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
    """
    블로그 활동 내역 조회 (달력용)
    """
    posts = db.query(BlogPost).filter(
        BlogPost.user_id == current_user.id
    ).all()
    
    activity_items = []
    seen = set()  # (date_str, repo_name) 중복 방지용
    
    for post in posts:
        date_str = post.created_at.strftime("%Y-%m-%d")
        repo_name = post.repository_name or "Unknown"
        
        # 날짜와 레포지토리가 동일한 기록은 하나만 표시
        if (date_str, repo_name) in seen:
            continue
            
        seen.add((date_str, repo_name))
        color = get_repo_color(repo_name)
        
        activity_items.append(ActivityItem(
            date=date_str,
            color=color,
            repository_name=repo_name
        ))
    
    return activity_items
