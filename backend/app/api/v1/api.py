from fastapi import APIRouter
from app.api.v1.endpoints import auth, users, avatar
# AI가 임시로 추가한 엔드포인트 - 백엔드 팀에서 구현 필요
# from app.api.v1.endpoints import AI_generated_friends, AI_generated_blog, AI_generated_chat, AI_generated_dashboard

api_router = APIRouter()

# 만든 라우터들을 여기에 등록합니다.
# /api/v1/auth/login/github 형태로 접근하게 됩니다.
api_router.include_router(auth.router, prefix="/auth", tags=["auth"])
api_router.include_router(users.router, prefix="/users", tags=["users"])
api_router.include_router(avatar.router, prefix="/avatar", tags=["avatar"])

# ========== AI가 임시로 추가한 라우터들 (주석 처리) ==========
# 실제 구현은 백엔드 팀에서 해주세요!
# api_router.include_router(AI_generated_friends.router, prefix="/friends", tags=["friends"])
# api_router.include_router(AI_generated_blog.router, prefix="/blog", tags=["blog"])
# api_router.include_router(AI_generated_chat.router, prefix="/chat", tags=["chat"])
# api_router.include_router(AI_generated_dashboard.router, prefix="", tags=["dashboard"])  # quests, analytics, activity