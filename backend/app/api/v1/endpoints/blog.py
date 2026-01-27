from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.api.deps import get_db, get_current_user
from app.models.user import User
from app.models.blog_post import BlogPost
from datetime import datetime
from pydantic import BaseModel
from typing import List

router = APIRouter()

class BlogPostCreate(BaseModel):
    repository_name: str | None = None  # 레포지토리명 (예: "blog-a", "blog-b")
    title: str | None = None

class BlogPostResponse(BaseModel):
    id: int
    user_id: int
    repository_name: str | None
    title: str | None
    created_at: datetime

    class Config:
        from_attributes = True

class ActivityItem(BaseModel):
    date: str  # YYYY-MM-DD 형식
    color: str  # 색상 코드
    repository_name: str | None

# 레포지토리별 색상 매핑
REPOSITORY_COLORS = {
    "blog-a": "#3B82F6",  # 파란색
    "blog-b": "#10B981",  # 초록색
    "default": "#8B5CF6"  # 보라색 (기본)
}

@router.post("/post", response_model=BlogPostResponse)
async def create_blog_post(
    post: BlogPostCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    블로그 포스팅 기록 생성
    - 프론트엔드에서 블로그 포스팅 버튼을 눌렀을 때 호출
    - 주간 포스팅 횟수 통계를 위해 사용
    - repository_name: 레포지토리명 (달력 색상 구분용)
    """
    blog_post = BlogPost(
        user_id=current_user.id,
        repository_name=post.repository_name,
        title=post.title
    )
    db.add(blog_post)
    db.commit()
    db.refresh(blog_post)
    
    return blog_post

@router.get("/activity", response_model=List[ActivityItem])
async def get_blog_activity(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    블로그 활동 내역 조회 (달력용)
    - 사용자의 모든 블로그 포스팅 날짜와 레포지토리 정보 반환
    - 달력에서 잔디심기처럼 표시하기 위한 데이터
    """
    # 사용자의 모든 블로그 포스팅 조회
    posts = db.query(BlogPost).filter(
        BlogPost.user_id == current_user.id
    ).all()
    
    # 날짜별로 변환
    activity_items = []
    for post in posts:
        # datetime을 YYYY-MM-DD 형식으로 변환
        date_str = post.created_at.strftime("%Y-%m-%d")
        
        # 레포지토리에 따른 색상 선택
        repo_name = post.repository_name or "default"
        color = REPOSITORY_COLORS.get(repo_name.lower(), REPOSITORY_COLORS["default"])
        
        activity_items.append(ActivityItem(
            date=date_str,
            color=color,
            repository_name=post.repository_name
        ))
    
    return activity_items
