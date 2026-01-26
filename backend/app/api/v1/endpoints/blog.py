import logging
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from github import Github, GithubException
from celery.result import AsyncResult
import asyncio
import httpx
from celery import shared_task
from app.api.deps import get_current_user, get_db
from app.models.user import User
from app.schemas.blog import (
    BlogCreateMain, 
    BlogCreateDocs, 
    BlogDeployResponse, 
    BlogPostGenerationRequest,
    ThemeSettings # 기본값 생성을 위해 임포트
)
from app.services.github_client import GithubClient
from app.worker import (
    task_deploy_chirpy, 
    task_deploy_docs, 
    task_generate_blog_post,
    celery_app
)
from app.core.security import decrypt_token

router = APIRouter()

# 로거 설정
logger = logging.getLogger(__name__)

# =================================================================
# 1. 기술 블로그 생성 API (Main Blog) - [수정 완료]
# =================================================================
@router.post("/main", response_model=BlogDeployResponse, status_code=status.HTTP_202_ACCEPTED)
def deploy_main_blog(
    request: BlogCreateMain,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    사용자 메인 GitHub Pages 블로그(Chirpy 테마)를 생성 및 배포합니다.
    """
    # 1. 토큰 복호화
    user_token = decrypt_token(current_user.github_access_token)
    
    try:
        # 2. GitHub 연결 및 사용자 정보 획득
        g = Github(user_token)
        github_user = g.get_user()
        username = github_user.login
        repo_name = f"{username}.github.io"

        # 3. 레포지토리 생성 시도
        try:
            repo_desc = request.blog_tagline or "Tech blog powered by Eggit"
            repo = github_user.create_repo(
                name=repo_name,
                description=repo_desc,
                auto_init=False, # 빈 레포지토리로 생성 (Chirpy 코드를 push하기 위함)
                homepage=f"https://{repo_name}"
            )
            logger.info(f"✅ Created new repository: {repo_name}")
            
        except GithubException as e:
            if e.status == 422:
                # 422 Unprocessable Entity: 이미 레포지토리가 존재함
                # 주의: 기존 레포지토리가 있다면 워커가 Force Push로 덮어씌울 수 있음
                logger.warning(f"ℹ️ Repo {repo_name} already exists. Proceeding to overwrite/deploy...")
            else:
                error_msg = e.data.get('message', 'Unknown error') if e.data else str(e)
                logger.error(f"❌ Failed to create repo: {error_msg}")
                raise HTTPException(status_code=500, detail=f"Failed to create repo: {error_msg}")

        # 4. 워커에 전달할 데이터 구성 (ThemeSettings 호환성 확보)
        # request.theme_settings가 None이면 기본값 객체를 생성하여 dump
        theme_data = (
            request.theme_settings.model_dump() 
            if request.theme_settings 
            else ThemeSettings().model_dump()
        )

        user_info = {
            "github_username": username,
            "blog_title": request.blog_title,
            "blog_tagline": request.blog_tagline,
            "description": request.description,
            "email": request.author_email or github_user.email, # 이메일 없을 경우 GitHub 프로필 이메일 사용
            "author_name": request.author_name or github_user.name or username, # 이름 없을 경우 ID 사용
            "theme_settings": theme_data # 6가지 핵심 컬러 포함됨
        }

        # 5. Celery 비동기 작업 실행
        task = task_deploy_chirpy.delay(user_token, repo_name, user_info)

        return BlogDeployResponse(
            task_id=task.id,
            status="processing",
            message=f"Main blog deployment started for {repo_name}.",
            result_url=f"https://{username}.github.io"
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Unexpected error in deploy_main_blog: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# =================================================================
# 2. 문서 사이트 생성 API (Docs Site) - [기존 유지]
# =================================================================
@router.post("/docs", response_model=BlogDeployResponse, status_code=status.HTTP_202_ACCEPTED)
def deploy_docs_site(
    request: BlogCreateDocs,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # ... (기존 코드와 동일) ...
    user_token = decrypt_token(current_user.github_access_token)

    project_info = {
        "project_name": request.project_name,
        "description": request.description,
        "theme_settings": request.theme_settings.model_dump() if request.theme_settings else None
    }

    try:
        task = task_deploy_docs.delay(user_token, request.target_repo, project_info)
        
        owner, repo = request.target_repo.split('/')
        expected_url = f"https://{owner}.github.io/{repo}"

        return BlogDeployResponse(
            task_id=task.id,
            status="processing",
            message="Docs site deployment started.",
            result_url=expected_url
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# =================================================================
# 3. [수정됨] AI 블로그 포스팅 생성 요청 API (Trigger)
# =================================================================
@router.post("/posts/generate", status_code=status.HTTP_202_ACCEPTED)
def generate_blog_post_trigger(
    request: BlogPostGenerationRequest,
    current_user: User = Depends(get_current_user),
):
    """
    프론트엔드에서 이 주소(/posts/generate)로 요청을 보냅니다.
    """
    # 1. 사용자 토큰 복호화
    user_token = decrypt_token(current_user.github_access_token)

    # 2. Celery 태스크 실행 (비동기)
    # Pydantic 모델을 dict로 변환하여 워커에 전달
    task = task_generate_blog_post.delay(user_token, request.model_dump())

    # 3. Task ID 반환 (프론트엔드가 이걸로 폴링함)
    return {
        "task_id": task.id,
        "status": "processing",
        "message": "AI analysis started."
    }


# =================================================================
# 4. [NEW] 작업 상태 조회 API (Polling)
# =================================================================
@router.get("/tasks/{task_id}")
def get_task_status(task_id: str):
    """
    Celery 작업 상태 및 결과 조회
    """
    # AS-IS: task_result = AsyncResult(task_id)
    # TO-BE: app 인자를 통해 Backend 설정이 포함된 인스턴스를 전달
    task_result = AsyncResult(task_id, app=celery_app) # <--- 'app=celery_app' 추가
    
    response = {
        "task_id": task_id,
        "status": task_result.state
    }

    if task_result.state == 'SUCCESS':
        response["result"] = task_result.result
    elif task_result.state == 'FAILURE':
        response["error"] = str(task_result.info)
    else:
        response["message"] = "Task is processing..."
        
    return response