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
    status: QuestStatus  # 상세 상태 반환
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
    
    # 2. 이번 주/오늘의 진행 상황 조회
    today = datetime.now(timezone.utc).date()
    
    user_quests = db.query(UserQuest).filter(
        UserQuest.user_id == effective_user_id
    ).all()
    
    uq_map = {uq.quest_id: uq for uq in user_quests}

    # 3. 응답 구성
    result = []
    for q in active_quests:
        status = QuestStatus.NOT_STARTED
        uq = uq_map.get(q.id)
        
        if uq:
            # 기간 유효성 체크 (데일리는 오늘 완료했는지, 위클리는 이번 주인지 등)
            # 여기서는 단순하게 모델에 저장된 status를 기본으로 하되 
            # 기간이 지난 작년의 데이터 등을 걸러내야 할 수 있지만, 
            # 현재는 서비스에서 이미 필터링하여 저장하므로 uq.status를 신뢰함
            status = uq.status
            
            # 기간 체크 로직 (필요 시 보강)
            if uq.completed_at:
                last_completed = uq.completed_at.date()
                if "DAILY" in q.frequency.value:
                    if last_completed != today:
                        status = QuestStatus.NOT_STARTED
        
        freq_type = q.frequency.value if hasattr(q.frequency, 'value') else str(q.frequency)
        if "." in freq_type:
            freq_type = freq_type.split(".")[-1]

        result.append(QuestDto(
            id=q.id,
            text=q.title,
            exp=q.exp_reward,
            status=status,
            type=freq_type
        ))
        
    return result

@router.post("/claim/{quest_id}")
def claim_quest(
    quest_id: int,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user),
):
    """
    퀘스트 보상 수령
    """
    from app.services import quest_service
    result = quest_service.claim_quest_reward(db, current_user.id, quest_id)
    if not result.get("success"):
        raise HTTPException(status_code=400, detail=result.get("message"))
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
