from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timedelta
from app.models import UserDashboard, BlogPost, User
from app.utils.github_client import fetch_github_stats
from app.utils.datetime_utils import now_utc, days_ago_kst

def get_combined_dashboard(db: Session, user: User) -> dict:
    """
    [Core Logic] GitHub 캐싱 데이터 + 블로그 실시간 데이터 병합
    """
    # 1. 대시보드 조회 (없으면 생성)
    dashboard = db.query(UserDashboard).filter(UserDashboard.user_id == user.id).first()
    if not dashboard:
        dashboard = UserDashboard(user_id=user.id)
        db.add(dashboard)
        db.commit()
        db.refresh(dashboard)

    # 2. GitHub 데이터 갱신 여부 체크 (1시간 쿨타임)
    should_update = False
    if not dashboard.last_github_updated_at:
        should_update = True
    elif now_utc() - dashboard.last_github_updated_at > timedelta(hours=1):
        should_update = True

    if should_update and user.github_access_token:
        print(f"🔄 Fetching fresh GitHub stats for {user.username}...")
        gh_data = fetch_github_stats(user.github_access_token, user.username)
        
        if gh_data:
            dashboard.github_stats = {
                "total_commits": gh_data["total_commits"],
                "total_prs": gh_data["total_prs"],
                "total_issues": gh_data["total_issues"],
                "total_stars": gh_data["total_stars"],
                "calendar": gh_data["calendar"]
            }
            dashboard.tech_stack = gh_data["top_languages"]
            dashboard.last_github_updated_at = now_utc()
            db.commit()
            db.refresh(dashboard)

    # 3. 블로그 데이터 집계 (Real-time)
    # 이번주 포스팅 수 (KST 기준 7일 전부터)
    seven_days_ago = days_ago_kst(7)
    weekly_count = db.query(BlogPost).filter(
        BlogPost.user_id == user.id,
        BlogPost.created_at >= seven_days_ago
    ).count()

    # 4. 최종 데이터 구조 반환
    return {
        "username": user.username,
        "total_visitors": dashboard.total_visitors, # 트래킹으로 누적된 값
        "weekly_post_count": weekly_count,
        "tech_stack": dashboard.tech_stack,
        "github_stats": dashboard.github_stats,
        "last_updated": dashboard.last_github_updated_at
    }