from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session
from app.api import deps
from app.services.github_service import GitHubService
from app.crud import crud_user, crud_avatar
from app.core import security
from app.schemas.user import UserResponse
from app.models.avatar import Avatar
from app.services import quest_service

router = APIRouter()

@router.post("/login/github")
async def login_github(code: str, response: Response, db: Session = Depends(deps.get_db)):
    # 1. GitHub Code -> Access Token 교환
    tokens = await GitHubService.get_token(code)
    
    # 2. GitHub Access Token -> 유저 정보 조회
    github_info = await GitHubService.get_user_info(tokens["access_token"])
    
    # 3. DB 저장 또는 업데이트
    user = crud_user.create_or_update_user(db, github_info, tokens)
    
    # 4. 우리 서비스 전용 JWT 토큰 발급 (보안/세션 유지용)
    # user.id (PK)를 담아서 토큰 생성
    access_token = security.create_access_token(user.id)
    
    # 🍪 HttpOnly 쿠키로 토큰 설정 (XSS 공격 방지)
    response.set_cookie(
        key="access_token",
        value=access_token,
        httponly=True,  # JavaScript 접근 차단
        secure=False,   # 개발: False, 프로덕션: True (HTTPS 필수)
        samesite="lax", # CSRF 공격 방지
        max_age=60 * 60 * 24 * 30  # 30일
    )
    
    # 5. 아바타 존재 여부 확인 (설문조사 완료 여부)
    avatar = crud_avatar.get_avatar_by_user_id(db, user.id)
    has_avatar = avatar is not None
    
    # 6. 🎯 자동 출석 체크 (아바타가 있을 때만)
    quest_result = None
    if has_avatar:
        quest_result = quest_service.auto_check_in_user(db, user.id)
        # quest_result: {"already_completed": bool, "exp_gained": int, "new_level": int, ...}
    
    # 7. 응답 구성
    result = {
        "access_token": access_token,  # 기존 호환성 유지
        "token_type": "bearer",
        "user": UserResponse.model_validate(user),
        "has_avatar": has_avatar
    }
    
    # 아바타 정보 추가 (레벨, 경험치)
    if avatar:
        result["avatar"] = {
            "level": avatar.level,
            "exp": avatar.exp,
            "growth_stage": avatar.growth_stage.value,
            "avatar_name": avatar.meta.name,
            "match_type": avatar.meta.match_type.value
        }
    
    # 퀘스트 결과 추가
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
