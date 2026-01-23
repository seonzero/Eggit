from typing import Generator, Optional
from fastapi import Depends, HTTPException, status
# [변경 1] HTTPBearer와 자격 증명 모델 임포트
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials 
from jose import jwt, JWTError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.session import SessionLocal
from app.models.user import User 

# [변경 2] OAuth2PasswordBearer 대신 HTTPBearer 사용
# (이것이 Docs에 단순 'Authorize' 버튼과 토큰 입력창을 생성합니다)
security = HTTPBearer()

def get_db() -> Generator:
    try:
        db = SessionLocal()
        yield db
    finally:
        db.close()

def get_current_user(
    db: Session = Depends(get_db),
    # [변경 3] HTTPBearer를 의존성으로 주입받아 credentials 객체를 가져옴
    credentials: HTTPAuthorizationCredentials = Depends(security)
) -> User:
    
    # [변경 4] 객체 내부에서 순수 토큰 문자열만 추출 (Bearer 접두사 제외된 값)
    token = credentials.credentials

    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="자격 증명을 검증할 수 없습니다.",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    try:
        # 이후 로직은 기존과 동일하게 token 문자열을 사용하면 됩니다.
        
        # 1. 토큰 디코딩
        payload = jwt.decode(
            token, 
            settings.SECRET_KEY, 
            algorithms=[settings.ALGORITHM]
        )
        
        # 2. 토큰 안의 내용(sub) 꺼내기
        user_id: str = payload.get("sub")
        if user_id is None:
            raise credentials_exception
            
    except JWTError:
        # 토큰 형식이 잘못되었거나, 만료되었거나, 서명이 안 맞을 때
        raise credentials_exception
        
    # 3. DB에서 유저 찾기
    user = db.query(User).filter(User.id == user_id).first()
    
    if user is None:
        raise credentials_exception
        
    return user