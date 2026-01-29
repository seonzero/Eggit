from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.api.deps import get_db, get_current_user
from app.models.user import User
from datetime import datetime, timedelta
from pydantic import BaseModel

router = APIRouter()

class WeeklyAnalytics(BaseModel):
    weekly_posts: int  # 이번 주 포스팅 횟수
    weekly_commits: int  # 이번 주 커밋 수 (추후 구현)
    weekly_visitors: int  # 이번 주 방문자 수 (추후 구현)

def get_monday_of_week(date: datetime) -> datetime:
    """
    주어진 날짜가 속한 주의 월요일 00:00:00을 반환
    """
    days_since_monday = date.weekday()
    monday = date - timedelta(days=days_since_monday)
    return monday.replace(hour=0, minute=0, second=0, microsecond=0)

@router.get("/", response_model=WeeklyAnalytics)
async def get_analytics(
    user_id: int = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    대시보드용 통계 데이터 조회
    """
    target_user = current_user
    if user_id:
        target_user = db.query(User).filter(User.id == user_id).first()
        if not target_user:
            return WeeklyAnalytics(weekly_posts=0, weekly_commits=0, weekly_visitors=0)

    # TODO: GitHub API를 사용하여 이번 주 포스팅/커밋 수 조회
    return WeeklyAnalytics(
        weekly_posts=0,
        weekly_commits=0,
        weekly_visitors=target_user.total_visits # 우선 total_visits를 보여줌
    )
