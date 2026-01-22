from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.api import deps
from app.models.user import User
from app.models.friend import Friendship, FriendStatus
from app.schemas.friend import FriendRequestCreate, FriendResponse

router = APIRouter()

# 친구 요청 보내기 (POST /api/v1/friends/request)
@router.post("/request", response_model=FriendResponse)
def send_friend_request(
    request: FriendRequestCreate,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user),
):
    # 1. 'username'(영어 아이디)으로 친구 찾기
    # DB 스키마 사진에 따르면 username이 문자열 ID입니다.
    target_user = db.query(User).filter(User.username == request.target_username).first()
    
    if not target_user:
        raise HTTPException(status_code=404, detail="해당 아이디를 가진 유저를 찾을 수 없습니다.")
    
    # 2. 자기 자신에게 요청 불가
    if target_user.id == current_user.id:
        raise HTTPException(status_code=400, detail="나 자신에게는 친구 요청을 보낼 수 없습니다.")

    # 3. 이미 친구 관계나 요청이 있는지 확인 (로직 동일)
    existing = db.query(Friendship).filter(
        or_(
            (Friendship.requester_id == current_user.id) & (Friendship.addressee_id == target_user.id),
            (Friendship.requester_id == target_user.id) & (Friendship.addressee_id == current_user.id)
        )
    ).first()

    if existing:
        msg = "이미 친구 사이입니다." if existing.status == FriendStatus.ACCEPTED else "이미 친구 요청을 보냈거나 받았습니다."
        raise HTTPException(status_code=400, detail=msg)

    # 4. 요청 저장 (로직 동일)
    new_friendship = Friendship(
        requester_id=current_user.id,
        addressee_id=target_user.id,
        status=FriendStatus.PENDING
    )
    db.add(new_friendship)
    db.commit()
    db.refresh(new_friendship)
    
    return new_friendship