from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.api import deps
from app.models.quest import Quest, UserQuest, QuestStatus
from app.models.user import User
from app.services import quest_service
from datetime import datetime, timezone
from typing import List, Optional, Any
from pydantic import BaseModel

router = APIRouter()

class QuestDto(BaseModel):
    id: int
    text: str
    exp: int
    done: bool

class QuestTrigger(BaseModel):
    action: str  # "BLOG", "DOCS", "FRIEND"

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
            done=is_done
        ))
        
    return result

@router.post("/check")
def check_quest_completion(
    trigger: QuestTrigger,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
):
    """
    퀘스트 달성 트리거 (Frontend or Other Services calling this)
    action: "BLOG" (포스팅), "DOCS" (기술문서), "FRIEND" (친구방문)
    """
    action_map = {
        "BLOG": "블로그 포스팅 작성",
        "DOCS": "기술 문서(Docs) 작성",
        "FRIEND": "친구 블로그 방문"
    }
    
    quest_title = action_map.get(trigger.action)
    if not quest_title:
        raise HTTPException(status_code=400, detail=f"Invalid action type. Allowed: {list(action_map.keys())}")
        
    result = quest_service.check_and_complete_quest(db, current_user.id, quest_title)
    
    return result
