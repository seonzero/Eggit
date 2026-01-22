from typing import Dict
from fastapi import WebSocket

class ConnectionManager:
    def __init__(self):
        # 접속한 유저들을 관리하는 딕셔너리
        # Key: user_id (int), Value: WebSocket 객체
        self.active_connections: Dict[int, WebSocket] = {}

    async def connect(self, websocket: WebSocket, user_id: int):
        await websocket.accept()
        self.active_connections[user_id] = websocket
        print(f"User {user_id} connected via WebSocket.")

    def disconnect(self, user_id: int):
        if user_id in self.active_connections:
            del self.active_connections[user_id]
            print(f"User {user_id} disconnected.")

    # 특정 유저에게 메시지 전송 (1:1 채팅)
    async def send_personal_message(self, message: str, receiver_id: int):
        if receiver_id in self.active_connections:
            websocket = self.active_connections[receiver_id]
            await websocket.send_text(message)
            return True # 전송 성공
        return False # 상대방이 오프라인임

manager = ConnectionManager()