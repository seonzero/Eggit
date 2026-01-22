from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.api import deps
from app.crud import crud_avatar
from app.schemas.avatar import AvatarCreate, AvatarResponse
from app.models.user import User
from app.models.avatar import GrowthStage

router = APIRouter()

# 아바타 생성 (POST /api/v1/avatar/)
@router.post("/", response_model=AvatarResponse)
def create_my_avatar(
    avatar_in: AvatarCreate,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user),
):
    
    # 이미 아바타가 존재하는지 체크
    existing_avatar = crud_avatar.get_avatar_by_user_id(db, current_user.id)
    if existing_avatar:
        raise HTTPException(status_code=400, detail="이미 아바타가 존재합니다.")

    new_avatar = crud_avatar.create_user_avatar(db, current_user.id, avatar_in)
    
    return AvatarResponse(
        id=new_avatar.id,
        level=new_avatar.level,
        exp=new_avatar.exp,
        growth_stage=new_avatar.growth_stage,
        avatar_name=new_avatar.meta.name,
        match_type=new_avatar.meta.match_type)


# 내 아바타 조회 (GET /api/v1/avatar/me)
@router.get("/me", response_model=AvatarResponse)
def read_my_avatar(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user),
):
    avatar = crud_avatar.get_avatar_by_user_id(db, current_user.id)
    if not avatar:
        raise HTTPException(status_code=404, detail="아바타가 존재하지 않습니다.")
    
    return AvatarResponse(
        id=avatar.id,
        level=avatar.level,
        exp=avatar.exp,
        growth_stage=avatar.growth_stage,
        avatar_name=avatar.meta.name,
    )