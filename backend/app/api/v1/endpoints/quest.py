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
    ai_suggestion: dict | None = None  # 🆕 추가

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
        
        # 🆕 사용자 요청: Daily Blog Challenge는 완료된 경우에만 목록에 노출
        if q.title == QuestTitle.DAILY_BLOG_CHALLENGE and not is_done:
            continue

        # frequency가 Enum인 경우 value를 가져오고, 아니면 문자열 그대로 사용
        freq_type = q.frequency.value if hasattr(q.frequency, 'value') else str(q.frequency)
        if "." in freq_type:
            freq_type = freq_type.split(".")[-1]

        # 해당 유저의 퀘스트 정보(AI 추천 포함) 조회
        ai_sugg = None
        if q.title == QuestTitle.DAILY_BLOG_CHALLENGE:
            uq = db.query(UserQuest).filter(
                UserQuest.user_id == current_user.id,
                UserQuest.quest_id == q.id
            ).order_by(UserQuest.created_at.desc()).first()
            if uq:
                ai_sugg = uq.ai_suggestion

        result.append(QuestDto(
            id=q.id,
            text=q.title,
            exp=q.exp_reward,
            done=is_done,
            type=freq_type,
            ai_suggestion=ai_sugg
        ))
        
    return result

@router.get("/daily-blog-challenge")
async def get_daily_blog_challenge(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user),
):
    """
    선물 상자 클릭 시 호출: 오늘의 블로그 챌린지 주제를 가져옵니다.
    """
    from app.services import daily_blog_service
    return await daily_blog_service.get_or_create_daily_blog_challenge(db, current_user)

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
