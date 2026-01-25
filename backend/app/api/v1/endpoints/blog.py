from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from github import Github, GithubException
from celery.result import AsyncResult

from app.api.deps import get_current_user, get_db
from app.models.user import User
# BlogPostGenerationRequest 스키마 추가
from app.schemas.blog import (
    BlogCreateMain, 
    BlogCreateDocs, 
    BlogDeployResponse, 
    BlogPostGenerationRequest 
)
# task_generate_blog_post 워커 추가
from app.worker import (
    task_deploy_chirpy, 
    task_deploy_docs, 
    task_generate_blog_post,
    celery_app
)
from app.core.security import decrypt_token

router = APIRouter()

# =================================================================
# 1. 기술 블로그 생성 API (Main Blog) - [기존 유지]
# =================================================================
@router.post("/main", response_model=BlogDeployResponse, status_code=status.HTTP_202_ACCEPTED)
def deploy_main_blog(
    request: BlogCreateMain,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # ... (기존 코드와 동일) ...
    user_token = decrypt_token(current_user.github_access_token)
    
    try:
        g = Github(user_token)
        github_user = g.get_user()
        username = github_user.login
        repo_name = f"{username}.github.io"

        try:
            repo_desc = request.blog_tagline or "Tech blog powered by Eggit"
            repo = github_user.create_repo(
                name=repo_name,
                description=repo_desc,
                auto_init=False,
                homepage=f"https://{repo_name}"
            )
        except GithubException as e:
            if e.status == 422:
                print(f"ℹ️ Repo {repo_name} already exists. Proceeding...")
            else:
                raise HTTPException(status_code=500, detail=f"Failed to create repo: {e.data.get('message')}")

        user_info = {
            "github_username": username,
            "blog_title": request.blog_title,
            "blog_tagline": request.blog_tagline,
            "description": request.description,
            "email": request.author_email or github_user.email,
            "author_name": request.author_name or github_user.name,
            "theme_settings": request.theme_settings.model_dump() if request.theme_settings else None
        }

        task = task_deploy_chirpy.delay(user_token, repo_name, user_info)

        return BlogDeployResponse(
            task_id=task.id,
            status="processing",
            message="Main blog deployment started.",
            result_url=f"https://{username}.github.io"
        )
    except Exception as e:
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
# 3. [NEW] AI 블로그 포스팅 뼈대 생성 API (Template 1)
# =================================================================
@router.post("/posts/generate", status_code=status.HTTP_202_ACCEPTED)
def generate_blog_post_template(
    request: BlogPostGenerationRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    [Template 1] AI 기술 블로그 포스팅 뼈대 생성 요청
    1. DB에서 사용자 GitHub 토큰 복호화
    2. Celery Worker에 레포지토리 분석 요청 (Auto-Anchoring 포함)
    """
    
    # 1. 토큰 복호화 (DB에서 가져옴)
    user_token = decrypt_token(current_user.github_access_token)
    
    try:
        # 2. 데이터 직렬화 (Pydantic -> Dict)
        # mode='json'을 사용해 datetime 객체를 ISO string으로 변환
        request_data = request.model_dump(mode='json')

        # 3. 비동기 작업 시작
        task = task_generate_blog_post.delay(
            token=user_token,
            request_data=request_data
        )

        # 4. 응답 반환
        return {
            "task_id": task.id,
            "status": "processing",
            "message": "AI is analyzing the repository to generate a blog template."
        }

    except Exception as e:
        print(f"❌ Post Generation Request Failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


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