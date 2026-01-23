from fastapi import APIRouter, Depends
from app.api import deps
from app.models.user import User

router = APIRouter()

# 친구 목록 조회
@router.get("/")
def get_friends(current_user: User = Depends(deps.get_current_user)):
    """
    친구 목록 반환 (임시 스텁)
    TODO: 실제 친구 관계 DB 구현 필요
    """
    # 임시로 빈 배열 반환
    return []

# 친구 요청 보내기
@router.post("/request/{user_id}")
def send_friend_request(
    user_id: int,
    current_user: User = Depends(deps.get_current_user)
):
    """
    친구 요청 전송 (임시 스텁)
    TODO: 친구 요청 DB 구현 필요
    """
    return {"message": "친구 요청을 보냈습니다.", "user_id": user_id}

# 친구 요청 수락
@router.post("/accept/{request_id}")
def accept_friend_request(
    request_id: int,
    current_user: User = Depends(deps.get_current_user)
):
    """
    친구 요청 수락 (임시 스텁)
    TODO: 친구 요청 수락 로직 구현 필요
    """
    return {"message": "친구 요청을 수락했습니다.", "request_id": request_id}

# 받은 친구 요청 목록
@router.get("/requests")
def get_friend_requests(current_user: User = Depends(deps.get_current_user)):
    """
    받은 친구 요청 목록 (임시 스텁)
    TODO: 친구 요청 목록 DB 구현 필요
    """
    return []
