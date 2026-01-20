import httpx
from app.core.config import settings
from fastapi import HTTPException

# 깃 로그인 과정
class GitHubService:
    @staticmethod
    async def get_token(code: str):
        """프론트에서 받은 code를 사용하여 GitHub Access Token을 요청"""
        async with httpx.AsyncClient() as client:
            response = await client.post(
                "https://github.com/login/oauth/access_token",
                headers={"Accept": "application/json"},
                data={
                    "client_id": settings.GITHUB_CLIENT_ID,
                    "client_secret": settings.GITHUB_CLIENT_SECRET,
                    "code": code,
                },
            )
            
            if response.status_code != 200:
                raise HTTPException(status_code=400, detail="GitHub 통신 오류")
                
            data = response.json()
            if "error" in data:
                raise HTTPException(status_code=400, detail=data.get("error_description"))
                
            return data

    @staticmethod
    async def get_user_info(access_token: str):
        """Access Token으로 유저 프로필 정보 조회"""
        async with httpx.AsyncClient() as client:
            response = await client.get(
                "https://api.github.com/user",
                headers={
                    "Authorization": f"Bearer {access_token}",
                    "Accept": "application/json",
                },
            )
            
            if response.status_code != 200:
                raise HTTPException(status_code=401, detail="GitHub 유저 정보 조회 실패")
                
            return response.json()