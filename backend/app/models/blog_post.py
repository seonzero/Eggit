from sqlalchemy import Column, Integer, String, DateTime, Text, ForeignKey
from sqlalchemy.sql import func
from app.models.base import Base
from sqlalchemy.orm import relationship

class BlogPost(Base):
    __tablename__ = "blog_posts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    repository_name = Column(String(255), nullable=True)  # 레포지토리명 (예: "blog-a", "blog-b")
    title = Column(String(500), nullable=True)  # 나중에 제목을 저장할 수도 있음
    created_at = Column(DateTime, default=func.now(), index=True)  # 주간 통계를 위해 인덱스 추가

    # Relationship
    user = relationship("User", backref="blog_posts")
