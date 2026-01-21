from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.api.v1.api import api_router

app = FastAPI()
app.mount("/static", StaticFiles(directory="static"), name="static")

def get_application():
    _app = FastAPI(
        title="Eggit API",
        description="GitHub Blog Automation & Gamification Service",
        version="1.0.0"
    )

    # ---------------------------------------------------------
    # CORS 설정 (React 연동 필수)
    # ---------------------------------------------------------
    origins = [
        "http://localhost:3000",    # React 개발 서버
        "http://127.0.0.1:3000",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]

    _app.add_middleware(
        CORSMiddleware,
        allow_origins=origins,
        allow_credentials=True,     # 쿠키/헤더 허용
        allow_methods=["*"],        # GET, POST, PUT, DELETE 등 모두 허용
        allow_headers=["*"],
    )

    # ---------------------------------------------------------
    # 라우터 등록
    # ---------------------------------------------------------
    _app.include_router(api_router, prefix="/api/v1")

    return _app

app = get_application()

# ---------------------------------------------------------
# 헬스 체크용 루트 엔드포인트
# ---------------------------------------------------------
@app.get("/")
def health_check():
    return {"status": "ok", "message": "Eggit Backend is running!"}