from fastapi import APIRouter, Depends
from app.api import deps
from app.models.user import User

router = APIRouter()

# 채팅 메시지 조회
@router.get("/{friend_id}/messages")
def get_chat_messages(
    friend_id: int,
    current_user: User = Depends(deps.get_current_user)
):
    """
    특정 친구와의 채팅 메시지 조회 (임시 스텁)
    TODO: 실제 채팅 메시지 DB 구현 필요
    """
    return []

# 채팅 메시지 전송
@router.post("/send")
def send_chat_message(current_user: User = Depends(deps.get_current_user)):
    """
    채팅 메시지 전송 (임시 스텁)
    TODO: 실제 채팅 메시지 전송 로직 구현 필요
    """
    return {"message": "메시지를 전송했습니다."}
