from sqlalchemy import Column, Integer, String, ForeignKey, Enum
from sqlalchemy.orm import relationship
from app.models.base import Base
import enum

# [cite_start]성장 단계 Enum 정의 [cite: 664, 772]
class GrowthStage(str, enum.Enum):
    EGG = "EGG"       # 알
    CHILD = "CHILD"   # 유년기
    ADULT = "ADULT"   # 성년기
    MASTER = "MASTER" # 마스터

# 1. 아바타 도감 테이블 (AvatarMeta)
# [cite_start]"캐릭터 도감" -> "AvatarMeta"로 통일 [cite: 672]
class AvatarMeta(Base):
    __tablename__ = "avatar_metas"

    id = Column(Integer, primary_key=True, index=True)
    match_type = Column(String(50), nullable=False, unique=True) # 성향 매칭 키워드 (예: "E", "I")
    name = Column(String(50), nullable=False)                    # 아바타 종족 이름 (다람쥐 등)
    
    # 이미지 URL들
    image_egg = Column(String(500), nullable=True)
    image_child = Column(String(500), nullable=True)
    image_adult = Column(String(500), nullable=True)
    image_master = Column(String(500), nullable=True)

# 2. 내 아바타 테이블 (Avatar)
# [cite_start]"UserCharacter" -> "Avatar"로 통일 [cite: 666, 670]
class Avatar(Base):
    __tablename__ = "avatars"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False) # 1:1 관계
    
    # [수정] character_meta_id -> avatar_meta_id 로 변경하여 통일성 유지
    avatar_meta_id = Column(Integer, ForeignKey("avatar_metas.id"), nullable=False)
    
    level = Column(Integer, default=1) 
    exp = Column(Integer, default=0) 
    growth_stage = Column(Enum(GrowthStage), default=GrowthStage.EGG)

    # 관계 설정
    # User 쪽에서 back_populates="avatar"로 받을 것이므로 여기서는 "user"
    user = relationship("User", back_populates="avatar")
    meta = relationship("AvatarMeta")