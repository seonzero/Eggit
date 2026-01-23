from fastapi import APIRouter, Depends
from app.api import deps
from app.models.user import User

router = APIRouter()

# 퀘스트 목록 조회
@router.get("/")
def get_quests(current_user: User = Depends(deps.get_current_user)):
    """
    퀘스트 목록 조회 (임시 스텁)
    TODO: 실제 퀘스트 시스템 구현 필요
    """
    return []

# 분석 데이터 조회
@router.get("/analytics")
def get_analytics(current_user: User = Depends(deps.get_current_user)):
    """
    사용자 분석 데이터 조회 (임시 스텁)
    TODO: 실제 분석 데이터 수집 및 제공 로직 구현 필요
    """
    return {
        "total_commits": 0,
        "total_exp": 0,
        "streak_days": 0
    }

# 활동 로그 조회
@router.get("/activity")
def get_activity(current_user: User = Depends(deps.get_current_user)):
    """
    사용자 활동 로그 조회 (임시 스텁)
    TODO: 실제 활동 로그 수집 및 제공 로직 구현 필요
    """
    return []
