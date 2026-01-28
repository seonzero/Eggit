from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.api import deps
from app.models.quest import Quest, UserQuest, QuestStatus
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
    type: str  # DAILY, WEEKLY 등

@router.get("/", response_model=List[QuestDto])
def read_my_quests(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user),
):
    """
    내 퀘스트 목록 및 달성 여부 조회
    """
    # 1. 모든 활성 퀘스트 조회
    active_quests = db.query(Quest).filter(Quest.is_active == True).all()
    
    # 2. 오늘 완료한 퀘스트 조회
    today = datetime.now(timezone.utc).date()
    
    completed_quest_ids = [
        uq.quest_id for uq in db.query(UserQuest).filter(
            UserQuest.user_id == current_user.id,
            UserQuest.status == QuestStatus.COMPLETED,
            func.date(UserQuest.completed_at) == today
        ).all()
    ]
    
    # 3. 응답 구성 (Frontend 형식에 맞춤)
    result = []
    for q in active_quests:
        is_done = q.id in completed_quest_ids
        result.append(QuestDto(
            id=q.id,
            text=q.title,  # Frontend expected 'text'
            exp=q.exp_reward,
            done=is_done,
            type=q.frequency.value if hasattr(q.frequency, 'value') else str(q.frequency)
        ))
        
    return result
