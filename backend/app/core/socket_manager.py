from typing import List, Dict
from fastapi import WebSocket
from collections import defaultdict


class ConnectionManager:
    def __init__(self):
        # 방(room) 별로 연결된 웹소켓들을 관리
        # Key: room_id (str), Value: List of (user_id, websocket) tuples
        self.rooms: Dict[str, List[tuple]] = defaultdict(list)

    def get_room_id(self, user_id: int, friend_id: int) -> str:
        """두 유저 간의 고유한 room_id 생성 (항상 같은 ID가 되도록 정렬)"""
        ids = sorted([user_id, friend_id])
        return f"chat_{ids[0]}_{ids[1]}"

    async def connect(self, websocket: WebSocket, user_id: int, friend_id: int):
        await websocket.accept()
        room_id = self.get_room_id(user_id, friend_id)
        self.rooms[room_id].append((user_id, websocket))
        print(f"User {user_id} joined room {room_id}. Room size: {len(self.rooms[room_id])}")

    def disconnect(self, user_id: int, friend_id: int):
        room_id = self.get_room_id(user_id, friend_id)
        # 해당 user_id의 연결을 찾아서 제거
        self.rooms[room_id] = [
            (uid, ws) for uid, ws in self.rooms[room_id] if uid != user_id
        ]
        print(f"User {user_id} left room {room_id}. Room size: {len(self.rooms[room_id])}")
        # 방이 비었으면 삭제
        if not self.rooms[room_id]:
            del self.rooms[room_id]

    async def send_to_room(self, message: str, user_id: int, friend_id: int):
        """같은 방에 있는 모든 사람에게 메시지 전송 (자신 포함)"""
        room_id = self.get_room_id(user_id, friend_id)
        for uid, websocket in self.rooms[room_id]:
            try:
                await websocket.send_text(message)
            except Exception as e:
                print(f"Error sending message to user {uid}: {e}")


manager = ConnectionManager()