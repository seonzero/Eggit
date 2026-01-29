from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import or_
from app.api.deps import get_db, get_current_user  # 의존성 주입 가정
from app.core.security import decrypt_token # 아까 작성한 복호화 함수
from app.services.github.github_service import GitHubService # 작성하신 서비스 클래스
from app.models.user import User # User 모델
from app.models.friend import Friendship
from app.models.chat import ChatMessage
from app.models.avatar import Avatar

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


@router.delete("/me")
async def delete_user_account(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    회원 탈퇴 - 사용자 계정 및 관련 데이터 삭제
    삭제되는 데이터:
    - 친구 관계 (Friendship)
    - 채팅 메시지 (ChatMessage)
    - 아바타 (Avatar)
    - 사용자 계정 (User)
    """
    user_id = current_user.id
    
    try:
        # 1. 친구 관계 삭제 (내가 요청한 것 + 내가 받은 것)
        friendships = db.query(Friendship).filter(
            or_(
                Friendship.requester_id == user_id,
                Friendship.addressee_id == user_id
            )
        ).all()
        
        for friendship in friendships:
            db.delete(friendship)
        
        print(f"[회원탈퇴] User {user_id}: {len(friendships)}개의 친구 관계 삭제")
        
        # 2. 채팅 메시지 삭제 (내가 보낸 것 + 내가 받은 것)
        chat_messages = db.query(ChatMessage).filter(
            or_(
                ChatMessage.sender_id == user_id,
                ChatMessage.receiver_id == user_id
            )
        ).all()
        
        for message in chat_messages:
            db.delete(message)
        
        print(f"[회원탈퇴] User {user_id}: {len(chat_messages)}개의 채팅 메시지 삭제")
        
        # 3. 아바타 삭제
        avatar = db.query(Avatar).filter(Avatar.user_id == user_id).first()
        if avatar:
            db.delete(avatar)
            print(f"[회원탈퇴] User {user_id}: 아바타 삭제")
        
        # 4. 사용자 계정 삭제
        db.delete(current_user)
        db.commit()
        
        print(f"[회원탈퇴] User {user_id}: 계정 삭제 완료")
        
        return {
            "message": "회원 탈퇴가 완료되었습니다.",
            "deleted_friendships": len(friendships),
            "deleted_messages": len(chat_messages)
        }
        
    except Exception as e:
        db.rollback()
        print(f"[회원탈퇴] 에러 발생: {e}")
        raise HTTPException(status_code=500, detail=f"회원 탈퇴 처리 중 오류가 발생했습니다: {str(e)}")
