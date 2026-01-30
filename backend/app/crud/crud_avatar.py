from sqlalchemy.orm import Session
from app.models.avatar import Avatar, AvatarMeta, GrowthStage
from app.schemas.avatar import AvatarCreate
from fastapi import HTTPException

# 성향에 맞는 도감 정보 찾기
def get_meta_by_match_type(db: Session, match_type: str):
    return db.query(AvatarMeta).filter(AvatarMeta.match_type == match_type).first()

# 내 아바타 조회
def get_avatar_by_user_id(db: Session, user_id: int):
    return db.query(Avatar).filter(Avatar.user_id == user_id).first()

# 아바타 생성 로직
def create_user_avatar(db: Session, user_id: int, avatar_in: AvatarCreate):
    # 1. 중복 확인
    existing_avatar = get_avatar_by_user_id(db, user_id)
    if existing_avatar:
        raise HTTPException(status_code=400, detail="이미 아바타가 존재합니다.")

    # 2. 도감 매칭
    meta = get_meta_by_match_type(db, avatar_in.match_type)
    if not meta:
        raise HTTPException(status_code=404, detail="해당 성향의 아바타 도감이 없습니다.")

    # 3. 아바타 생성
    db_obj = Avatar(
        user_id=user_id,
        avatar_meta_id=meta.id, # 컬럼명 변경 반영
        level=2,
        exp=0,
        growth_stage=GrowthStage.CHILD
    )
    
    db.add(db_obj)
    db.commit()
    db.refresh(db_obj)
    return db_obj