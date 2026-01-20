from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.api.deps import get_db, get_current_user  # 의존성 주입 가정
from app.core.security import decrypt_token # 아까 작성한 복호화 함수
from app.services.github_service import GitHubService # 작성하신 서비스 클래스
from app.models.user import User # User 모델

router = APIRouter()

@router.get("/me")
async def read_users_me(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # 1. DB에 저장된 암호화된 GitHub 토큰을 가져옵니다.
    encrypted_gh_token = current_user.github_access_token # 컬럼명이 github_token이라고 가정
    
    github_raw_data = None
    
    if encrypted_gh_token:
        # 2. 토큰 복호화
        decrypted_token = decrypt_token(encrypted_gh_token)
        
        if decrypted_token:
            # 3. GitHub API에 요청을 보내 모든 정보를 가져옵니다.
            try:
                github_raw_data = await GitHubService.get_user_info(decrypted_token)
            except Exception as e:
                print(f"GitHub API 호출 실패: {e}")
                # API 호출이 실패해도 내 정보 조회는 되어야 하므로 에러를 띄우지 않고 pass 하거나 null 처리
                pass

    # 4. DB 정보와 GitHub Raw Data를 합쳐서 반환합니다.
    return {
        "id": current_user.id,
        "email": current_user.email,
        "username": current_user.username,
        "avatar_url": current_user.avatar_url, # DB에 저장된 이미지
        "created_at": current_user.created_at,
        # 핵심: 깃허브에서 방금 받아온 따끈따끈한 전체 데이터
        "github_raw_info": github_raw_data 
    }