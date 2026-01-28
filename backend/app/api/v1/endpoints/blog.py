from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime
from typing import List
from pydantic import BaseModel

from app.api.deps import get_current_user, get_db
from app.models.user import User
from app.models.blog_post import BlogPost

router = APIRouter()

class BlogPostCreate(BaseModel):
    repository_name: str | None = None
    title: str | None = None
    post_type: str | None = None # tech-blog, project-doc, custom

class BlogPostResponse(BaseModel):
    id: int
    user_id: int
    repository_name: str | None
    title: str | None
    created_at: datetime

    class Config:
        from_attributes = True

@router.post("/post", response_model=BlogPostResponse)
async def create_blog_post(
    post: BlogPostCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    블로그 포스팅 기록 생성 및 퀘스트 완료 처리
    """
    blog_post = BlogPost(
        user_id=current_user.id,
        repository_name=post.repository_name,
        title=post.title
    )
    db.add(blog_post)
    db.commit()
    db.refresh(blog_post)
    
    # 🎯 퀘스트 자동 완료 처리
    from app.services import quest_service
    
    # 테크 블로그 혹은 커스텀 중 하나면 'Write Tech Blog or Custom' 완료
    if post.post_type in ["tech-blog", "custom"]:
        quest_service.complete_quest_by_title(db, current_user.id, "Write Tech Blog or Custom")
    elif post.post_type == "project-doc":
        quest_service.complete_quest_by_title(db, current_user.id, "Write Project Doc")
    
    return blog_post

@router.get("/activity")
async def get_blog_activity(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    posts = db.query(BlogPost).filter(BlogPost.user_id == current_user.id).all()
    return posts
