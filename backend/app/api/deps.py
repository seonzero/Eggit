from typing import Generator, Optional
from fastapi import Depends, HTTPException, status, Request
# [변경 1] HTTPBearer와 자격 증명 모델 임포트
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials 
from jose import jwt, JWTError
from sqlalchemy.orm import Session
from typing import Generator, Optional

from app.core.config import settings
from app.db.session import SessionLocal
from app.models.user import User 

# [변경 2] OAuth2PasswordBearer 대신 HTTPBearer 사용
# auto_error=False를 설정하여 쿠키를 통한 인증도 허용할 수 있게 함
security = HTTPBearer(auto_error=False)

def get_db() -> Generator:
    try:
        db = SessionLocal()
        yield db
    finally:
        db.close()

def get_current_user(
    db: Session = Depends(get_db),
    request: Request = None,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security)
) -> User:
    
    token = None
    if credentials:
        token = credentials.credentials
    elif request:
        token = request.cookies.get("access_token")

    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="자격 증명을 검증할 수 없습니다.",
        headers={"WWW-Authenticate": "Bearer"},
    )

    if not token:
        raise credentials_exception
    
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