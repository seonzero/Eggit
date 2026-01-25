from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from github import Github, GithubException

from app.api.deps import get_current_user, get_db
from app.models.user import User
from app.schemas.blog import BlogCreateMain, BlogCreateDocs, BlogDeployResponse
from app.worker import task_deploy_chirpy, task_deploy_docs
from app.core.security import decrypt_token

router = APIRouter()

# =================================================================
# 1. 기술 블로그 생성 API (Main Blog)
# =================================================================
@router.post("/main", response_model=BlogDeployResponse, status_code=status.HTTP_202_ACCEPTED)
def deploy_main_blog(
    request: BlogCreateMain,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    메인 기술 블로그(Chirpy)를 생성하고 배포합니다.
    1. GitHub API로 'username.github.io' 레포지토리 생성 (이미 있으면 pass)
    2. Celery Task로 템플릿 파일 및 커스텀 테마 설정 전송
    """
    
    # 1. 토큰 복호화
    user_token = decrypt_token(current_user.github_access_token)
    
    try:
        g = Github(user_token)
        github_user = g.get_user()
        username = github_user.login
        
        # 메인 블로그 레포지토리 이름 규칙
        repo_name = f"{username}.github.io"

        # 2. GitHub API: 빈 레포지토리 생성 시도
        try:
            print(f"Creating repo: {repo_name}...")
            # Pydantic Schema에 정의된 description 사용
            repo_desc = request.blog_tagline or "Tech blog powered by Eggit"
            
            repo = github_user.create_repo(
                name=repo_name,
                description=repo_desc,
                auto_init=False, # 빈 껍데기로 생성
                homepage=f"https://{repo_name}"
            )
        except GithubException as e:
            if e.status == 422: # 이미 존재하는 경우
                print(f"ℹ️ Repo {repo_name} already exists. Proceeding to overwrite...")
            else:
                raise HTTPException(status_code=500, detail=f"Failed to create repo: {e.data.get('message')}")

        # 3. Celery Task 호출 준비
        user_info = {
            "github_username": username,
            "blog_title": request.blog_title,
            "blog_tagline": request.blog_tagline,
            "description": request.description,
            "email": request.author_email or github_user.email,
            "author_name": request.author_name or github_user.name,
            "theme_settings": request.theme_settings.model_dump() if request.theme_settings else None
        }

        # 비동기 작업 시작
        task = task_deploy_chirpy.delay(user_token, repo_name, user_info)

        return BlogDeployResponse(
            task_id=task.id,
            status="processing",
            message="Main blog deployment started with custom theme.",
            result_url=f"https://{username}.github.io"
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# =================================================================
# 2. 문서 사이트 생성 API (Docs Site)
# =================================================================
@router.post("/docs", response_model=BlogDeployResponse, status_code=status.HTTP_202_ACCEPTED)
def deploy_docs_site(
    request: BlogCreateDocs,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    기존 프로젝트에 문서 사이트(Just-the-docs)를 배포합니다.
    1. Celery Task로 'gh-pages' 브랜치 생성 및 푸시
    2. GitHub Pages 설정 활성화
    """
    
    # 1. 토큰 복호화
    user_token = decrypt_token(current_user.github_access_token)

    # 2. 템플릿 치환 정보 구성
    project_info = {
        "project_name": request.project_name,
        "description": request.description,
        # ⭐ 핵심 수정: theme_settings 추가!
        "theme_settings": request.theme_settings.model_dump() if request.theme_settings else None
    }

    try:
        # 비동기 작업 시작
        task = task_deploy_docs.delay(user_token, request.target_repo, project_info)
        
        # 예상 URL 생성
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