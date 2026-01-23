from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import or_
from typing import List
from pydantic import BaseModel
from datetime import datetime

from app.api import deps
from app.core.socket_manager import manager
from app.models.chat import ChatMessage
from app.models.user import User
from app.models.friend import Friendship, FriendStatus
from app.core import security
from jose import jwt, JWTError
from app.core.config import settings

router = APIRouter()


# 채팅 메시지 응답 스키마
class ChatMessageResponse(BaseModel):
    id: int
    sender_id: int
    receiver_id: int
    message: str
    created_at: datetime
    is_mine: bool  # 내가 보낸 메시지인지 여부
    
    class Config:
        from_attributes = True


# 친구 관계 확인 헬퍼 함수
def check_friendship(db: Session, user_id: int, friend_id: int) -> bool:
    """두 유저가 친구인지 확인"""
    friendship = db.query(Friendship).filter(
        Friendship.status == FriendStatus.ACCEPTED,
        or_(
            (Friendship.requester_id == user_id) & (Friendship.addressee_id == friend_id),
            (Friendship.requester_id == friend_id) & (Friendship.addressee_id == user_id)
        )
    ).first()
    return friendship is not None


# 채팅 히스토리 조회 (GET /api/v1/chat/history/{friend_id})
@router.get("/history/{friend_id}", response_model=List[ChatMessageResponse])
def get_chat_history(
    friend_id: int,
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user),
):
    # 1. 친구 관계 확인
    if not check_friendship(db, current_user.id, friend_id):
        raise HTTPException(status_code=403, detail="친구 관계가 아니므로 채팅 내역을 볼 수 없습니다.")
    
    # 2. 대화 내역 조회 (나와 상대방 사이의 모든 메시지)
    messages = db.query(ChatMessage).filter(
        or_(
            (ChatMessage.sender_id == current_user.id) & (ChatMessage.receiver_id == friend_id),
            (ChatMessage.sender_id == friend_id) & (ChatMessage.receiver_id == current_user.id)
        )
    ).order_by(ChatMessage.created_at.desc()).offset(skip).limit(limit).all()
    
    # 3. 결과를 시간순으로 정렬 후 반환 (오래된 순)
    messages = list(reversed(messages))
    
    result = []
    for msg in messages:
        result.append(ChatMessageResponse(
            id=msg.id,
            sender_id=msg.sender_id,
            receiver_id=msg.receiver_id,
            message=msg.message,
            created_at=msg.created_at,
            is_mine=(msg.sender_id == current_user.id)
        ))
    
    return result


# WebSocket은 헤더에 토큰을 넣기 힘들어서, 쿼리 파라미터로 받습니다.
# 예: ws://localhost:8000/api/v1/chat/ws/2?token=eyJ...
@router.websocket("/ws/{friend_id}")
async def chat_endpoint(
    websocket: WebSocket,
    friend_id: int,
    token: str,  # URL에서 토큰 받기 (?token=...)
    db: Session = Depends(deps.get_db)
):
    # 1. 토큰 검증 및 내 ID 찾기
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[security.ALGORITHM])
        user_id: int = int(payload.get("sub"))
    except (JWTError, ValueError):
        await websocket.close(code=1008)  # 인증 실패
        return

    # 2. 친구 관계 확인
    if not check_friendship(db, user_id, friend_id):
        await websocket.close(code=1003)  # 친구가 아님
        return

    # 3. 연결 수락 (Manager에 등록)
    await manager.connect(websocket, user_id)

    try:
        while True:
            # 4. 클라이언트로부터 메시지 수신 (대기)
            data = await websocket.receive_text()
            
            # 5. DB에 메시지 저장
            new_message = ChatMessage(
                sender_id=user_id,
                receiver_id=friend_id,
                message=data
            )
            db.add(new_message)
            db.commit()

            # 6. 상대방에게 실시간 전송 (접속해 있다면)
            sent = await manager.send_personal_message(f"[User {user_id}]: {data}", friend_id)
            
            # 7. 나에게도 전송 확인 메시지
            await manager.send_personal_message(f"[Me]: {data}", user_id)

    except WebSocketDisconnect:
        # 연결 끊김 처리
        manager.disconnect(user_id)
    except Exception as e:
        print(f"Error: {e}")
        manager.disconnect(user_id)