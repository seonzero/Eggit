from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.api import deps
from app.models.user import User
from app.models.guestbook import Guestbook
from app.schemas.guestbook import GuestbookCreate, GuestbookResponse
from app.services import quest_service

router = APIRouter()

@router.post("", response_model=GuestbookResponse)
def create_guestbook_entry(
    entry: GuestbookCreate,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user),
):
    """
    친구 홈피에 방명록 남기기
    - 작성 후 '방명록 3회 작성' 위클리 퀘스트 달성 여부 확인
    """
    # 1. 주인 확인
    owner = db.query(User).filter(User.id == entry.owner_id).first()
    if not owner:
        raise HTTPException(status_code=404, detail="해당 유저를 찾을 수 없습니다.")

    # 2. 방명록 저장
    new_entry = Guestbook(
        owner_id=entry.owner_id,
        author_id=current_user.id,
        content=entry.content
    )
    db.add(new_entry)
    db.commit()
    db.refresh(new_entry)

    # 3. 위클리 퀘스트 확인
    quest_reward = quest_service.check_guestbook_quest_achievements(db, current_user.id)
    
    # 응답 객체에 작성자 이름 등을 포함하기 
    response_data = GuestbookResponse.from_orm(new_entry)
    response_data.author_name = current_user.username
    
    return response_data

@router.get("/{owner_id}", response_model=List[GuestbookResponse])
def get_guestbook_list(
    owner_id: int,
    db: Session = Depends(deps.get_db)
):
    """
    특정 유저(또는 나)의 홈피 방명록 목록 조회 (시간순 정렬)
    """
    entries = db.query(Guestbook).filter(Guestbook.owner_id == owner_id).order_by(Guestbook.created_at.asc()).all()
    
    result = []
    for e in entries:
        resp = GuestbookResponse.from_orm(e)
        if e.author:
            resp.author_name = e.author.username
        else:
            resp.author_name = "삭제된 유저"
        result.append(resp)
        
    return result

@router.delete("/{guestbook_id}")
def delete_guestbook_entry(
    guestbook_id: int,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
):
    """
    방명록 삭제 (작성자 또는 홈피 주인만 가능)
    """
    entry = db.query(Guestbook).filter(Guestbook.id == guestbook_id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="방명록을 찾을 수 없습니다.")
        
    if entry.author_id != current_user.id and entry.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="삭제 권한이 없습니다.")
        
    db.delete(entry)
    db.commit()
    return {"message": "방명록이 삭제되었습니다."}
