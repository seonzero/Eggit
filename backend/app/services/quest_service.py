from sqlalchemy.orm import Session
from app.models.quest import Quest, UserQuest, QuestStatus, QuestTitle
from app.services import avatar_service
from datetime import datetime, timezone, timedelta
from typing import Optional, Dict, Any

def get_monday_of_week(dt: datetime) -> datetime:
    """주어진 날짜가 포함된 주의 월요일 00:00:00 (UTC) 반환"""
    monday = dt - timedelta(days=dt.weekday())
    return monday.replace(hour=0, minute=0, second=0, microsecond=0)

def check_weekly_streak_achievements(db: Session, user_id: int) -> Optional[Dict[str, Any]]:
    """
    데일리 체크인 이후 실행되는 위클리 추가 성취 확인 로직
    - 현재는 '연속 3일 출석' 퀘스트만 포함
    """
    streak_quest = db.query(Quest).filter(
        Quest.title == QuestTitle.THREE_DAY_STREAK,
        Quest.is_active == True
    ).first()
    
    if not streak_quest:
        return None

    now = datetime.now(timezone.utc)
    today = now.date()
    monday = get_monday_of_week(now)
    
    # 2. 이번 주 월요일 이후의 출석 데이터 수집
    daily_quest = db.query(Quest).filter(Quest.title == QuestTitle.DAILY_CHECKIN).first()
    if not daily_quest:
        return None
        
    checkins = db.query(UserQuest).filter(
        UserQuest.user_id == user_id,
        UserQuest.quest_id == daily_quest.id,
        UserQuest.status.in_([QuestStatus.COMPLETED, QuestStatus.CLAIMED]),
        UserQuest.completed_at >= monday
    ).all()
    
    checkin_dates = {c.completed_at.date() for c in checkins if c.completed_at}
    
    # 3. 연속 3일(오늘, 어제, 그저께) 달성 여부 확인
    is_streak_achieved = all((today - timedelta(days=i)) in checkin_dates for i in range(3))
    
    # 월요일 리셋 규칙: 그저께(T-2)가 이번 주 월요일보다 이전이면 무시
    if is_streak_achieved and (today - timedelta(days=2)) < monday.date():
        is_streak_achieved = False

    if is_streak_achieved:
        # 보상 지급 처리 (중앙화된 함수 사용)
        return complete_quest_by_title(db, user_id, QuestTitle.THREE_DAY_STREAK)
            
    return None

def auto_check_in_user(db: Session, user_id: int) -> Optional[Dict[str, Any]]:
    """
    로그인 시 자동으로 Daily Check-in Quest를 처리하고 추가 성취(연속 출석 등)를 트리거함
    """
    daily_quest = db.query(Quest).filter(
        Quest.title == QuestTitle.DAILY_CHECKIN,
        Quest.is_active == True
    ).first()
    
    if not daily_quest:
        return None
    
    now = datetime.now(timezone.utc)
    today = now.date()
    
    # 1. 중복 출석 확인 (오늘 이미 달성했거나 보상을 받았는지)
    existing_quest = db.query(UserQuest).filter(
        UserQuest.user_id == user_id,
        UserQuest.quest_id == daily_quest.id,
        UserQuest.status.in_([QuestStatus.COMPLETED, QuestStatus.CLAIMED])
    ).order_by(UserQuest.completed_at.desc()).first()
    
    if existing_quest and existing_quest.completed_at and existing_quest.completed_at.date() == today:
        return {
            "already_completed": True,
            "status": existing_quest.status,
            "exp_gained": 0,
            "message": "오늘 이미 출석했습니다."
        }
    
    # 2. 보상 지급 (아바타 경험치) - 수동 수령 방식으로 변경 (여기서는 지급하지 않음)
    from app.crud import crud_avatar
    avatar = crud_avatar.get_avatar_by_user_id(db, user_id)
    if not avatar:
        return None
    
    # 3. 출석 기록 데이터베이스 업데이트 (COMPLETED로 설정, 경험치는 지급하지 않음)
    if existing_quest:
        existing_quest.status = QuestStatus.COMPLETED
        existing_quest.completed_at = now
    else:
        new_user_quest = UserQuest(
            user_id=user_id,
            quest_id=daily_quest.id,
            status=QuestStatus.COMPLETED,
            completed_at=now
        )
        db.add(new_user_quest)
    
    db.commit()
    
    # 4. 연쇄 퀘스트 확인 (연속 출석 등)
    streak_reward = check_weekly_streak_achievements(db, user_id)
    
    message = "출석 퀘스트 달성! '보상 받기' 버튼을 눌러 경험치를 수령하세요."
    if streak_reward and not streak_reward.get("already_completed"):
        message += f" | {streak_reward['quest_title']}도 달성되었습니다!"
 
    return {
        "already_completed": False,
        "exp_gained": 0, # 이제 0으로 고정 (수동 수령 전)
        "streak_reward": streak_reward,
        "current_level": avatar.level,
        "current_exp": avatar.exp,
        "message": message
    }

def complete_quest_by_title(db: Session, user_id: int, quest_title: QuestTitle) -> Optional[Dict[str, Any]]:
    """
    퀘스트 제목으로 퀘스트를 달성(COMPLETED) 상태로 변경함 (보상은 사용자가 직접 수령 필요)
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
        UserQuest.status.in_([QuestStatus.COMPLETED, QuestStatus.CLAIMED])
    ).first()
    
    # 보상 제한 체크 (데일리: 하루 1회, 위클리: 주 1회)
    if existing_quest and existing_quest.completed_at:
        last_completed = existing_quest.completed_at.date()
        freq_type = quest.frequency.name if hasattr(quest.frequency, 'name') else str(quest.frequency)
        
        if "DAILY" in freq_type:
            if last_completed == today:
                return {"already_completed": True, "message": "오늘 이미 완료한 데일리 퀘스트입니다."}
        
        elif "WEEKLY" in freq_type:
            current_year, current_week, _ = today.isocalendar()
            last_year, last_week, _ = last_completed.isocalendar()
            
            if current_year == last_year and current_week == last_week:
                return {"already_completed": True, "message": "이번 주에 이미 완료한 위클리 퀘스트입니다."}

    # 보상 지급을 하지 않고 상태만 COMPLETED로 변경 (이미 CLAIMED 면 변경 안 함)
    if existing_quest:
        if existing_quest.status != QuestStatus.CLAIMED:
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
    return {
        "quest_title": quest.title,
        "status": QuestStatus.COMPLETED
    }

def claim_quest_reward(db: Session, user_id: int, quest_id: int) -> Dict[str, Any]:
    """
    사용자가 직접 버튼을 눌러 보상을 수령함
    - 상태가 COMPLETED인 것만 가능
    - 수령 후 상태를 CLAIMED로 변경 및 경험치 지급
    """
    user_quest = db.query(UserQuest).filter(
        UserQuest.user_id == user_id,
        UserQuest.quest_id == quest_id,
        UserQuest.status == QuestStatus.COMPLETED
    ).first()

    if not user_quest:
        return {"success": False, "message": "수령할 수 있는 보상이 없거나 이미 수령했습니다."}

    from app.crud import crud_avatar
    avatar = crud_avatar.get_avatar_by_user_id(db, user_id)
    if not avatar:
        return {"success": False, "message": "아바타를 찾을 수 없습니다."}

    quest = db.query(Quest).filter(Quest.id == quest_id).first()
    if not quest:
        return {"success": False, "message": "퀘스트 정보를 찾을 수 없습니다."}

    old_level = avatar.level
    avatar_service.add_experience(db, avatar, quest.exp_reward)
    
    user_quest.status = QuestStatus.CLAIMED
    db.commit()
    db.refresh(avatar)

    return {
        "success": True,
        "exp_gained": quest.exp_reward,
        "old_level": old_level,
        "new_level": avatar.level,
        "new_exp": avatar.exp,
        "max_exp": avatar_service.get_required_exp(avatar.level),
        "status": QuestStatus.CLAIMED
    }

def check_guestbook_quest_achievements(db: Session, user_id: int) -> Optional[Dict[str, Any]]:
    """
    방명록 작성 시 실행되는 위클리 퀘스트 성취 확인 로직
    - 이번 주 월요일 이후 작성한 방명록 개수가 3개 이상이면 보상 지급
    """
    quest = db.query(Quest).filter(
        Quest.title == QuestTitle.GUESTBOOK_THREE_TIMES,
        Quest.is_active == True
    ).first()
    
    if not quest:
        return None

    now = datetime.now(timezone.utc)
    monday = get_monday_of_week(now)

    # 이번 주에 이미 완료(COMPLETED) 또는 수령(CLAIMED)했는지 확인
    already_done = db.query(UserQuest).filter(
        UserQuest.user_id == user_id,
        UserQuest.quest_id == quest.id,
        UserQuest.status.in_([QuestStatus.COMPLETED, QuestStatus.CLAIMED]),
        UserQuest.completed_at >= monday
    ).first()

    if already_done:
        return None

    # 2. 이번 주 작성한 방명록 개수 확인
    from app.models.guestbook import Guestbook
    count = db.query(Guestbook).filter(
        Guestbook.author_id == user_id,
        Guestbook.created_at >= monday
    ).count()

    if count >= 3:
        return complete_quest_by_title(db, user_id, QuestTitle.GUESTBOOK_THREE_TIMES)
        
    return None