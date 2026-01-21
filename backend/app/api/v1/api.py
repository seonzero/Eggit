from fastapi import APIRouter
from app.api.v1.endpoints import auth, users, avatar

api_router = APIRouter()

# 만든 라우터들을 여기에 등록합니다.
# /api/v1/auth/login/github 형태로 접근하게 됩니다.
api_router.include_router(auth.router, prefix="/auth", tags=["auth"])
api_router.include_router(users.router, prefix="/users", tags=["users"])
api_router.include_router(avatar.router, prefix="/avatar", tags=["avatar"])