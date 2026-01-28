from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func, and_
from app.api.deps import get_db, get_current_user
from app.models.user import User
from app.models.blog_post import BlogPost
from datetime import datetime, timedelta
from pydantic import BaseModel

router = APIRouter()

class DashboardAnalytics(BaseModel):
    totalCommits: int  # 이번 주 커밋 수 (추후 구현)
    totalPosts: int    # 이번 주 포스팅 횟수
    weeklyVisitors: int # 이번 주 방문자 수 (추후 구현)

def get_monday_of_week(date: datetime) -> datetime:
    """
    주어진 날짜가 속한 주의 월요일 00:00:00을 반환
    """
    # weekday(): 월요일=0, 일요일=6
    days_since_monday = date.weekday()
    monday = date - timedelta(days=days_since_monday)
    return monday.replace(hour=0, minute=0, second=0, microsecond=0)

@router.get("/", response_model=DashboardAnalytics)
async def get_analytics(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    대시보드용 통계 데이터 조회
    - totalPosts: 이번 주(월요일 기준) 블로그 포스팅 횟수
    - totalCommits: 이번 주 커밋 수 (추후 구현)
    - weeklyVisitors: 이번 주 방문자 수 (추후 구현)
    """
    now = datetime.now()
    monday_this_week = get_monday_of_week(now)
    next_monday = monday_this_week + timedelta(days=7)
    
    # 이번 주 블로그 포스팅 횟수
    weekly_posts = db.query(func.count(BlogPost.id)).filter(
        and_(
            BlogPost.user_id == current_user.id,
            BlogPost.created_at >= monday_this_week,
            BlogPost.created_at < next_monday
        )
    ).scalar() or 0
    
    return DashboardAnalytics(
        totalPosts=weekly_posts,
        totalCommits=0,  # 추후 GitHub API 연동
        weeklyVisitors=84  # 테스트용 기본값 (프론트 디자인 확인용)
    )
