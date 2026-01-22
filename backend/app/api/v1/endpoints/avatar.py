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
    new_avatar = crud_avatar.create_user_avatar(db, current_user.id, avatar_in)
    
    return AvatarResponse(
        id=new_avatar.id,
        level=new_avatar.level,
        exp=new_avatar.exp,
        growth_stage=new_avatar.growth_stage,
        avatar_name=new_avatar.meta.name,
        image_url=new_avatar.meta.image_egg # 초기 생성시 알 이미지
    )


# 내 아바타 조회 (GET /api/v1/avatar/me)
@router.get("/me", response_model=AvatarResponse)
def read_my_avatar(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user),
):
    avatar = crud_avatar.get_avatar_by_user_id(db, current_user.id)
    if not avatar:
        raise HTTPException(status_code=404, detail="아바타가 존재하지 않습니다.")
    
    # 성장 단계별 이미지 매핑
    image_url = None
    if avatar.growth_stage == GrowthStage.EGG:
        image_url = avatar.meta.image_egg
    elif avatar.growth_stage == GrowthStage.CHILD:
        image_url = avatar.meta.image_child
    elif avatar.growth_stage == GrowthStage.ADULT:
        image_url = avatar.meta.image_adult
    elif avatar.growth_stage == GrowthStage.MASTER:
        image_url = avatar.meta.image_master

    return AvatarResponse(
        id=avatar.id,
        level=avatar.level,
        exp=avatar.exp,
        growth_stage=avatar.growth_stage,
        avatar_name=avatar.meta.name,
        image_url=image_url
    )