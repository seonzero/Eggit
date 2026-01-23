from fastapi import APIRouter, Depends
from app.api import deps
from app.models.user import User

router = APIRouter()

# 블로그 존재 여부 확인
@router.get("/check")
def check_blog_exists(current_user: User = Depends(deps.get_current_user)):
    """
    사용자의 블로그 존재 여부 확인 (임시 스텁)
    TODO: 실제 블로그 생성 여부 확인 로직 구현 필요
    """
    # 임시로 false 반환
    return {"exists": False}

# 블로그 생성
@router.post("/create")
def create_blog(current_user: User = Depends(deps.get_current_user)):
    """
    블로그 생성 (임시 스텁)
    TODO: GitHub Pages 블로그 생성 로직 구현 필요
    """
    return {"message": "블로그 생성 요청을 받았습니다."}

# 블로그 포스트 작성
@router.post("/post")
def create_blog_post(current_user: User = Depends(deps.get_current_user)):
    """
    블로그 포스트 작성 (임시 스텁)
    TODO: 블로그 포스트 작성 로직 구현 필요
    """
    return {"message": "포스트 작성 요청을 받았습니다."}
