from pydantic import BaseModel
from datetime import datetime
from app.models.friend import FriendStatus

# 친구의 'username'(영어 아이디)을 입력받음
class FriendRequestCreate(BaseModel):
    target_username: str 

class FriendResponse(BaseModel):
    id: int
    requester_id: int
    addressee_id: int
    status: FriendStatus
    created_at: datetime
    
    class Config:
        from_attributes = True