from sqlalchemy.orm import Session
from app.models.quest import Quest, UserQuest, QuestStatus, QuestTitle
from app.services import avatar_service
from datetime import datetime, timezone
from typing import Optional, Dict, Any

def auto_check_in_user(db: Session, user_id: int) -> Optional[Dict[str, Any]]:
    """
    로그인 시 자동으로 Daily Check-in Quest를 처리하는 함수
    """
    daily_quest = db.query(Quest).filter(
        Quest.title == QuestTitle.DAILY_CHECKIN,
        Quest.is_active == True
    ).first()
    
    if not daily_quest:
        return None
    
    today = datetime.now(timezone.utc).date()
    existing_quest = db.query(UserQuest).filter(
        UserQuest.user_id == user_id,
        UserQuest.quest_id == daily_quest.id,
        UserQuest.status == QuestStatus.COMPLETED
    ).first()
    
    if existing_quest and existing_quest.completed_at:
        completed_date = existing_quest.completed_at.date()
        if completed_date == today:
            return {
                "already_completed": True,
                "exp_gained": 0,
                "message": "오늘 이미 출석했습니다."
            }
    
    from app.crud import crud_avatar
    avatar = crud_avatar.get_avatar_by_user_id(db, user_id)
    if not avatar:
        return None
    
    old_level = avatar.level
    avatar_service.add_experience(db, avatar, daily_quest.exp_reward)
    
    if existing_quest:
        existing_quest.status = QuestStatus.COMPLETED
        existing_quest.completed_at = datetime.now(timezone.utc)
    else:
        new_user_quest = UserQuest(
            user_id=user_id,
            quest_id=daily_quest.id,
            status=QuestStatus.COMPLETED,
            completed_at=datetime.now(timezone.utc)
        )
        db.add(new_user_quest)
    
    db.commit()
    db.refresh(avatar)
    
    return {
        "already_completed": False,
        "exp_gained": daily_quest.exp_reward,
        "old_level": old_level,
        "new_level": avatar.level,
        "new_exp": avatar.exp,
        "message": f"출석 완료! +{daily_quest.exp_reward} EXP 획득"
    }

def complete_quest_by_title(db: Session, user_id: int, quest_title: QuestTitle) -> Optional[Dict[str, Any]]:
    """
    퀘스트 제목으로 퀘스트를 완료 처리하고 보상을 지급하는 함수
    """
    quest = db.query(Quest).filter(
        Quest.title == quest_title,
        Quest.is_active == True
    ).first()
    
    if not quest:
        return None
    
    today = datetime.now(timezone.utc).date()
    existing_quest = db.query(UserQuest).filter(
        UserQuest.user_id == user_id,
        UserQuest.quest_id == quest.id,
        UserQuest.status == QuestStatus.COMPLETED
    ).first()
    
    # 보상 제한 체크 (데일리: 하루 1회, 위클리: 주 1회)
    if existing_quest and existing_quest.completed_at:
        last_completed = existing_quest.completed_at.date()
        freq_type = quest.frequency.name if hasattr(quest.frequency, 'name') else str(quest.frequency)
        
        if "DAILY" in freq_type:
            if last_completed == today:
                return {"already_completed": True, "message": "오늘 이미 완료한 데일리 퀘스트입니다."}
        
        elif "WEEKLY" in freq_type:
            # 현재 연도와 주차(ISO week) 비교
            current_year, current_week, _ = today.isocalendar()
            last_year, last_week, _ = last_completed.isocalendar()
            
            if current_year == last_year and current_week == last_week:
                return {"already_completed": True, "message": "이번 주에 이미 완료한 위클리 퀘스트입니다."}

    from app.crud import crud_avatar
    avatar = crud_avatar.get_avatar_by_user_id(db, user_id)
    if not avatar:
        return None
        
    avatar_service.add_experience(db, avatar, quest.exp_reward)
    
    if existing_quest:
        existing_quest.completed_at = datetime.now(timezone.utc)
        existing_quest.status = QuestStatus.COMPLETED
    else:
        new_uq = UserQuest(
            user_id=user_id,
            quest_id=quest.id,
            status=QuestStatus.COMPLETED,
            completed_at=datetime.now(timezone.utc)
        )
        db.add(new_uq)
    
    db.commit()
    return {"exp_gained": quest.exp_reward, "new_level": avatar.level}
