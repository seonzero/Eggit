from sqlalchemy import Column, Integer, String, DateTime, Text, Boolean
from sqlalchemy.sql import func
from app.models.base import Base
from sqlalchemy.orm import relationship

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    github_id = Column(Integer, unique=True, index=True, nullable=False)
    username = Column(String(255), nullable=False)
    email = Column(String(255), nullable=True)
    avatar_url = Column(String(500), nullable=True)

    # 깃허브 토큰 설정
    github_access_token = Column(Text, nullable=True)
    github_refresh_token = Column(Text, nullable=True)
    github_token_expires_at = Column(DateTime, nullable=True)
    
    is_active = Column(Boolean, default=True)
    tutorial_completed = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())

    # Relationships
    avatar = relationship("Avatar", uselist=False, back_populates="user")
    posts = relationship("BlogPost", back_populates="user", cascade="all, delete-orphan")
    dashboard = relationship("UserDashboard", back_populates="user", uselist=False, cascade="all, delete-orphan")