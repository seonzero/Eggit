from sqlalchemy.orm import Session
from app.models.quest import Quest, UserQuest, QuestStatus, QuestTitle
from app.services import avatar_service
from datetime import datetime, timezone, timedelta
from typing import Optional, Dict, Any

def get_monday_of_week(dt: datetime) -> datetime:
    """주어진 날짜가 포함된 주의 월요일 00:00:00 (UTC) 반환"""
    monday = dt - timedelta(days=dt.weekday())
    return monday.replace(hour=0, minute=0, second=0, microsecond=0)

def check_and_reward_three_day_streak(db: Session, user_id: int) -> Optional[Dict[str, Any]]:
    """
    연속 3일 출석체크 위클리 퀘스트 로직
    - 월요일 00:00:00 이후의 데일리 체크인 기록을 조회
    - 오늘 포함 최근 3일 연속 기록이 있으면 보상 지급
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
    
    # 1. 이번 주에 이미 보상을 받았는지 확인
    existing_completion = db.query(UserQuest).filter(
        UserQuest.user_id == user_id,
        UserQuest.quest_id == streak_quest.id,
        UserQuest.status == QuestStatus.COMPLETED,
        UserQuest.completed_at >= monday
    ).first()
    
    if existing_completion:
        return None  # 이미 이번 주 보상 받음

    # 2. 이번 주 월요일부터의 데일리 체크인 기록 조회
    daily_quest = db.query(Quest).filter(Quest.title == QuestTitle.DAILY_CHECKIN).first()
    if not daily_quest:
        return None
        
    checkins = db.query(UserQuest).filter(
        UserQuest.user_id == user_id,
        UserQuest.quest_id == daily_quest.id,
        UserQuest.status == QuestStatus.COMPLETED,
        UserQuest.completed_at >= monday
    ).all()
    
    # 날짜 집합 생성
    checkin_dates = {c.completed_at.date() for c in checkins if c.completed_at}
    
    # 3. 연속성 검사 (오늘, 어제, 그저께)
    is_streak = True
    for i in range(3):
        target_date = today - timedelta(days=i)
        if target_date < monday.date() or target_date not in checkin_dates:
            is_streak = False
            break
            
    if is_streak:
        # 보상 지급
        from app.crud import crud_avatar
        avatar = crud_avatar.get_avatar_by_user_id(db, user_id)
        if avatar:
            avatar_service.add_experience(db, avatar, streak_quest.exp_reward)
            
            # 퀘스트 기록 생성/업데이트
            streak_record = db.query(UserQuest).filter(
                UserQuest.user_id == user_id,
                UserQuest.quest_id == streak_quest.id
            ).first()
            
            if streak_record:
                streak_record.status = QuestStatus.COMPLETED
                streak_record.completed_at = now
            else:
                new_uq = UserQuest(
                    user_id=user_id,
                    quest_id=streak_quest.id,
                    status=QuestStatus.COMPLETED,
                    completed_at=now
                )
                db.add(new_uq)
            
            db.commit()
            return {
                "quest_title": QuestTitle.THREE_DAY_STREAK,
                "exp_gained": streak_quest.exp_reward
            }
            
    return None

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
    ).order_by(UserQuest.completed_at.desc()).first()
    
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
    
    # --- 연속 출석체크 위클리 퀘스트 확인 ---
    streak_result = check_and_reward_three_day_streak(db, user_id)
    
    message = f"출석 완료! +{daily_quest.exp_reward} EXP 획득"
    if streak_result:
        message += f" | {streak_result['quest_title']} 달성! +{streak_result['exp_gained']} EXP 추가 획득"

    return {
        "already_completed": False,
        "exp_gained": daily_quest.exp_reward,
        "streak_reward": streak_result,
        "old_level": old_level,
        "new_level": avatar.level,
        "new_exp": avatar.exp,
        "message": message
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
