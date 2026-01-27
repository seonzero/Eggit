from sqlalchemy.orm import Session
from app.models.quest import Quest, UserQuest, QuestStatus, QuestFrequency
from app.services import avatar_service
from datetime import datetime, timezone
from typing import Optional, Dict, Any

def check_and_complete_quest(db: Session, user_id: int, quest_title: str) -> Optional[Dict[str, Any]]:
    """
    특정 퀘스트 달성 처리 및 경험치 지급 (General ver.)
    """
    # 1. Quest 찾기
    quest = db.query(Quest).filter(
        Quest.title == quest_title,
        Quest.is_active == True
    ).first()
    
    if not quest:
        return {
            "success": False,
            "message": f"Quest '{quest_title}' not found or inactive."
        }
    
    # 2. 오늘 날짜 (UTC)
    today = datetime.now(timezone.utc).date()
    
    # 3. 이미 완료했는지 확인 (DAILY 기준)
    existing_quest = db.query(UserQuest).filter(
        UserQuest.user_id == user_id,
        UserQuest.quest_id == quest.id,
        UserQuest.status == QuestStatus.COMPLETED
    ).first()
    
    # DAILY 퀘스트인 경우 날짜 체크
    if quest.frequency == QuestFrequency.DAILY:
        if existing_quest and existing_quest.completed_at:
            completed_date = existing_quest.completed_at.date()
            if completed_date == today:
                return {
                    "success": False,
                    "already_completed": True,
                    "img": None, # Frontend might expect consistent fields
                    "message": "이미 오늘 완료한 퀘스트입니다."
                }

    # ONE_TIME 퀘스트인 경우 (friend visit이 ONE_TIME일리는 없지만 혹시나)
    if quest.frequency == QuestFrequency.ONE_TIME:
        if existing_quest and existing_quest.status == QuestStatus.COMPLETED:
             return {
                "success": False,
                "already_completed": True,
                "message": "이미 완료한 퀘스트입니다."
            }
            
    # 4. 아바타 정보 및 경험치 지급
    from app.crud import crud_avatar
    avatar = crud_avatar.get_avatar_by_user_id(db, user_id)
    
    if not avatar:
        return {
            "success": False,
            "message": "Avatar not found."
        }

    old_level = avatar.level
    
    # 경험치 지급
    avatar_service.add_experience(db, avatar, quest.exp_reward)
    
    # 5. UserQuest 기록
    if existing_quest:
        existing_quest.status = QuestStatus.COMPLETED
        existing_quest.completed_at = datetime.now(timezone.utc)
    else:
        new_user_quest = UserQuest(
            user_id=user_id,
            quest_id=quest.id,
            status=QuestStatus.COMPLETED,
            completed_at=datetime.now(timezone.utc)
        )
        db.add(new_user_quest)
        
    db.commit()
    db.refresh(avatar)
    
    return {
        "success": True,
        "already_completed": False,
        "quest_title": quest.title,
        "exp_gained": quest.exp_reward,
        "new_level": avatar.level,
        "new_exp": avatar.exp,
        "message": f"'{quest.title}' 퀘스트 완료! +{quest.exp_reward} EXP"
    }

def auto_check_in_user(db: Session, user_id: int) -> Optional[Dict[str, Any]]:
    """
    로그인 시 자동으로 Daily Check-in Quest를 처리하는 함수 (Legacy Wrapper)
    """
    return check_and_complete_quest(db, user_id, "Daily Check-in")
