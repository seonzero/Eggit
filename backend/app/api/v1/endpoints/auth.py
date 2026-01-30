from fastapi import APIRouter, Depends, BackgroundTasks, Response
from sqlalchemy.orm import Session
from app.api import deps
from app.services.github.github_service import GitHubService
from app.crud import crud_user, crud_avatar
from app.core import security
from app.schemas.user import UserResponse
from app.models.avatar import Avatar
from app.models.dashboard import UserDashboard
from app.services import quest_service
from datetime import datetime

router = APIRouter()

@router.post("/login/github")
async def login_github(
    response: Response,  # <--- [핵심 수정] 여기에 Response 객체를 주입받아야 합니다.
    code: str, 
    background_tasks: BackgroundTasks,
    db: Session = Depends(deps.get_db)
):
    # 1. GitHub Code -> Access Token 교환
    tokens = await GitHubService.get_token(code)
    
    # 2. GitHub Access Token -> 유저 정보 조회
    github_info = await GitHubService.get_user_info(tokens["access_token"])
    
    # 3. DB 저장 또는 업데이트
    user = crud_user.create_or_update_user(db, github_info, tokens)
    
    # ============================================================================
    # 3-1. [대시보드 생성 및 데이터 동기화]
    # ============================================================================
    dashboard = db.query(UserDashboard).filter(UserDashboard.user_id == user.id).first()
    
    if not dashboard:
        # 1) 대시보드 객체 우선 생성 (빈 껍데기)
        dashboard = UserDashboard(
            user_id=user.id,
            total_visitors=0,
            today_visitors=0,
            tech_stack=[], 
            github_stats={},
            last_github_updated_at=datetime.now()
        )
        db.add(dashboard)
        db.commit()
        db.refresh(dashboard)

    # 2) [핵심] 백그라운드에서 깃허브 데이터 긁어오기 실행
    background_tasks.add_task(
        GitHubService.fetch_and_update_github_stats, 
        db, 
        user.id, 
        tokens["access_token"]
    )
    # ============================================================================

    # 4. JWT 토큰 발급
    access_token = security.create_access_token(user.id)
    
    # 5. 쿠키 설정 (이제 response 객체가 정의되었으므로 에러가 나지 않습니다)
    response.set_cookie(
        key="access_token",
        value=access_token,
        httponly=True,   # JavaScript 접근 차단
        secure=False,    # 로컬 개발 환경(HTTP)에서는 False여야 함
        samesite="lax",  # CSRF 공격 방지
        max_age=60 * 60 * 24 * 30  # 30일
    )
    
    # 6. 아바타 존재 여부 확인
    avatar = crud_avatar.get_avatar_by_user_id(db, user.id)
    has_avatar = avatar is not None
    
    # 7. 자동 출석 체크
    quest_result = None
    if has_avatar:
        quest_result = quest_service.auto_check_in_user(db, user.id)
    
    # 8. 응답 구성
    result = {
        "access_token": access_token,
        "token_type": "bearer",
        "user": UserResponse.model_validate(user),
        "has_avatar": has_avatar
    }
    
    if avatar:
        result["avatar"] = {
            "level": avatar.level,
            "exp": avatar.exp,
            "growth_stage": avatar.growth_stage.value,
            "avatar_name": avatar.meta.name,
            "match_type": avatar.meta.match_type.value
        }
    
    if quest_result:
        result["quest_check_in"] = quest_result
    
    return result


@router.post("/logout")
async def logout(response: Response):
    """로그아웃 - 쿠키 만료"""
    response.delete_cookie(
        key="access_token",
        httponly=True,
        secure=False,
        samesite="lax"
    )
    return {"message": "Successfully logged out"}