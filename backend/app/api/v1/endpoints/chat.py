from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends
from sqlalchemy.orm import Session
from app.api import deps
from app.core.socket_manager import manager
from app.models.chat import ChatMessage
from app.models.user import User
from app.core import security
from jose import jwt, JWTError
from app.core.config import settings

router = APIRouter()

# WebSocket은 헤더에 토큰을 넣기 힘들어서, 쿼리 파라미터로 받습니다.
# 예: ws://localhost:8000/api/v1/chat/ws/2?token=eyJ...
@router.websocket("/ws/{friend_id}")
async def chat_endpoint(
    websocket: WebSocket,
    friend_id: int,
    token: str, # URL에서 토큰 받기 (?token=...)
    db: Session = Depends(deps.get_db)
):
    # 1. 토큰 검증 및 내 ID 찾기
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[security.ALGORITHM])
        user_id: int = int(payload.get("sub"))
    except (JWTError, ValueError):
        await websocket.close(code=1008) # 인증 실패
        return

    # 2. 연결 수락 (Manager에 등록)
    await manager.connect(websocket, user_id)

    try:
        while True:
            # 3. 클라이언트로부터 메시지 수신 (대기)
            data = await websocket.receive_text()
            
            # 4. DB에 메시지 저장
            new_message = ChatMessage(
                sender_id=user_id,
                receiver_id=friend_id,
                message=data
            )
            db.add(new_message)
            db.commit()

            # 5. 상대방에게 실시간 전송 (접속해 있다면)
            await manager.send_personal_message(f"[User {user_id}]: {data}", friend_id)
            
            # (선택) 나에게도 내가 보낸 메시지를 다시 보여줄 수 있음
            # await manager.send_personal_message(f"[Me]: {data}", user_id)

    except WebSocketDisconnect:
        # 연결 끊김 처리
        manager.disconnect(user_id)
    except Exception as e:
        print(f"Error: {e}")
        manager.disconnect(user_id)