from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List
from app.api import deps
from app.models.dashboard import BlogPost # BlogPost 모델 임포트
from app.schemas.calendar import CalendarEventDto

router = APIRouter()

@router.get("/events", response_model=List[CalendarEventDto])
def get_calendar_events(
    user_id: int = None,
    db: Session = Depends(deps.get_db),
    current_user = Depends(deps.get_current_user)
):
    """
    모든 블로그 포스트 활동 로그를 가져옵니다.
    """
    effective_user_id = user_id if user_id else current_user.id
    
    posts = db.query(BlogPost).filter(
        BlogPost.user_id == effective_user_id
    ).order_by(BlogPost.created_at.desc()).all()

    results = []
    for post in posts:
        # created_at이 DateTime이므로 Date 문자열로 변환
        date_str = post.created_at.strftime("%Y-%m-%d")
        
        results.append(CalendarEventDto(
            id=post.id,
            title=post.title,
            date=date_str,
            type=post.theme_type, # "chirpy" or "docs"
            repo_name=post.repo_simple_name, # @property 활용
            url=post.post_url
        ))
    
    return results