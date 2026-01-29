from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.api import deps
from app.models.quest import Quest, UserQuest, QuestStatus, QuestTitle
from app.models.user import User
from datetime import datetime, timezone
from typing import List
from pydantic import BaseModel

router = APIRouter()

class QuestDto(BaseModel):
    id: int
    text: str
    exp: int
    done: bool
    type: str  # DAILY or WEEKLY

@router.get("/", response_model=List[QuestDto])
def read_quests_list(
    user_id: int = None,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user),
):
    """
    퀘스트 목록 및 달성 여부 조회 (자신 혹은 타인)
    """
    effective_user_id = user_id if user_id else current_user.id
    
    # 해당 유저 존재 확인
    target_user = db.query(User).filter(User.id == effective_user_id).first()
    if not target_user:
        raise HTTPException(status_code=404, detail="User not found")

    # 1. 모든 활성 퀘스트 조회
    active_quests = db.query(Quest).filter(Quest.is_active == True).all()
    
    # 2. 오늘 완료한 퀘스트 조회
    today = datetime.now(timezone.utc).date()
    
    completed_quest_ids = [
        uq.quest_id for uq in db.query(UserQuest).filter(
            UserQuest.user_id == effective_user_id,
            UserQuest.status == QuestStatus.COMPLETED,
            func.date(UserQuest.completed_at) == today
        ).all()
    ]
    
    # 3. 응답 구성
    result = []
    for q in active_quests:
        is_done = q.id in completed_quest_ids
        
        freq_type = q.frequency.value if hasattr(q.frequency, 'value') else str(q.frequency)
        if "." in freq_type:
            freq_type = freq_type.split(".")[-1]

        result.append(QuestDto(
            id=q.id,
            text=q.title,
            exp=q.exp_reward,
            done=is_done,
            type=freq_type
        ))
        
    return result

class QuestCompleteRequest(BaseModel):
    title: QuestTitle

@router.post("/complete")
def complete_quest(
    request: QuestCompleteRequest,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user),
):
    """
    퀘스트 제목으로 퀘스트 완료 처리
    """
    from app.services import quest_service
    result = quest_service.complete_quest_by_title(db, current_user.id, request.title)
    if not result:
        raise HTTPException(status_code=404, detail="Quest not found")
    return result
