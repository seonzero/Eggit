from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.api import deps
from app.services.github_service import GitHubService
from app.crud import crud_user
from app.core import security
from app.schemas.user import UserResponse
from app.models.avatar import Avatar

router = APIRouter()

@router.post("/login/github")
async def login_github(code: str, db: Session = Depends(deps.get_db)):
    # 1. GitHub Code -> Access Token 교환
    tokens = await GitHubService.get_token(code)
    
    # 2. GitHub Access Token -> 유저 정보 조회
    github_info = await GitHubService.get_user_info(tokens["access_token"])
    
    # 3. DB 저장 또는 업데이트
    user = crud_user.create_or_update_user(db, github_info, tokens)
    
    # 4. 우리 서비스 전용 JWT 토큰 발급 (보안/세션 유지용)
    # user.id (PK)를 담아서 토큰 생성
    access_token = security.create_access_token(user.id)
    
    # 5. 아바타 존재 여부 확인 (설문조사 완료 여부)
    has_avatar = db.query(Avatar).filter(Avatar.user_id == user.id).first() is not None
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": UserResponse.model_validate(user),
        "has_avatar": has_avatar  # 설문조사 완료 여부
    }