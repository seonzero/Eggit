from sqlalchemy.orm import Session
from app.models.quest import Quest, UserQuest, QuestStatus, QuestTitle
from app.services import avatar_service
from datetime import datetime, timezone, timedelta
from typing import Optional, Dict, Any

# ------------------------------------------------------------------
# [Helper] 주간 계산 (한국 시간 기준)
# ------------------------------------------------------------------
def get_monday_of_week_kst(dt: datetime) -> datetime:
    """주어진 날짜가 포함된 주의 월요일 00:00:00 (KST) 반환 (UTC로 변환)"""
    # UTC 시간을 KST로 변환
    kst = timezone(timedelta(hours=9))
    dt_kst = dt.astimezone(kst)
    
    # KST 기준 월요일 계산
    monday_kst = dt_kst - timedelta(days=dt_kst.weekday())
    monday_kst = monday_kst.replace(hour=0, minute=0, second=0, microsecond=0)
    
    # UTC로 다시 변환하여 반환
    return monday_kst.astimezone(timezone.utc)

# ------------------------------------------------------------------
# [Core] 주간 출석 체크 (월-일 중 5일 출석)
# ------------------------------------------------------------------
def check_weekly_attendance(db: Session, user_id: int) -> Optional[Dict[str, Any]]:
    """주간 출석 체크 (월-일 중 5일 출석)"""
    attendance_quest = db.query(Quest).filter(
        Quest.title == QuestTitle.WEEKLY_ATTENDANCE,
        Quest.is_active == True
    ).first()
    
    if not attendance_quest:
        return None

    now = datetime.now(timezone.utc)
    monday = get_monday_of_week_kst(now)
    
    # 이번 주 일일 출석 횟수 계산 (데일리 퀘스트 ID 기반)
    daily_quest = db.query(Quest).filter(Quest.title == QuestTitle.DAILY_CHECKIN).first()
    if not daily_quest:
        return None
        
    # 보상을 받은(CLAIMED) 일일 출석만 주간 출석으로 인정
    checkins = db.query(UserQuest).filter(
        UserQuest.user_id == user_id,
        UserQuest.quest_id == daily_quest.id,
        UserQuest.status == QuestStatus.CLAIMED,
        UserQuest.completed_at >= monday
    ).all()
    
    checkin_count = len({c.completed_at.date() for c in checkins if c.completed_at})
    
    # 주간 출석 퀘스트 업데이트 또는 생성
    user_quest = db.query(UserQuest).filter(
        UserQuest.user_id == user_id,
        UserQuest.quest_id == attendance_quest.id
    ).first()
    
    if user_quest:
        # 이번 주에 이미 보상을 받았는지 확인
        if user_quest.status == QuestStatus.CLAIMED and user_quest.completed_at and user_quest.completed_at >= monday:
            return None
        
        # 주간 리셋 및 갱신 로직
        is_new_week = user_quest.completed_at and user_quest.completed_at < monday
        user_quest.weekly_checkin_count = checkin_count
        
        if is_new_week or (checkin_count >= 5 and user_quest.status != QuestStatus.COMPLETED):
            user_quest.status = QuestStatus.COMPLETED if checkin_count >= 5 else QuestStatus.IN_PROGRESS
            if checkin_count >= 5:
                user_quest.completed_at = now
    else:
        # 신규 생성
        user_quest = UserQuest(
            user_id=user_id,
            quest_id=attendance_quest.id,
            status=QuestStatus.COMPLETED if checkin_count >= 5 else QuestStatus.IN_PROGRESS,
            weekly_checkin_count=checkin_count,
            completed_at=now if checkin_count >= 5 else None
        )
        db.add(user_quest)
    
    db.commit()
    
    if checkin_count >= 5:
        return {
            "quest_title": attendance_quest.title,
            "status": QuestStatus.COMPLETED,
            "checkin_count": checkin_count
        }
    return None

# ------------------------------------------------------------------
# [Core] 자동 출석 체크 (로그인 시 호출) - [CRITICAL FIX]
# ------------------------------------------------------------------
def auto_check_in_user(db: Session, user_id: int) -> Optional[Dict[str, Any]]:
    daily_quest = db.query(Quest).filter(
        Quest.title == QuestTitle.DAILY_CHECKIN,
        Quest.is_active == True
    ).first()
    
    if not daily_quest:
        return None
    
    now = datetime.now(timezone.utc)
    today = now.date()
    
    # 1. 기록 조회 (상태 조건 없이 조회해야 함!)
    existing_quest = db.query(UserQuest).filter(
        UserQuest.user_id == user_id,
        UserQuest.quest_id == daily_quest.id
    ).first()
    
    from app.crud import crud_avatar
    avatar = crud_avatar.get_avatar_by_user_id(db, user_id)
    if not avatar:
        return None

    # 2. 상태별 분기 처리
    if existing_quest:
        last_completed_date = existing_quest.completed_at.date() if existing_quest.completed_at else None
        
        # A. 이미 보상을 받은 경우 (CLAIMED)
        if existing_quest.status == QuestStatus.CLAIMED:
            if last_completed_date == today:
                # 오늘 이미 다 받음 -> 아무것도 하지 않음 (상태 유지)
                return {
                    "already_completed": True,
                    "exp_gained": 0,
                    "message": "오늘 이미 출석했습니다."
                }
            else:
                # 날짜가 지났음 -> 다시 COMPLETED로 리셋 (새로운 출석)
                existing_quest.status = QuestStatus.COMPLETED
                existing_quest.completed_at = now
        
        # B. 완료는 했지만 아직 안 받은 경우 (COMPLETED)
        elif existing_quest.status == QuestStatus.COMPLETED:
            if last_completed_date != today:
                # 날짜만 갱신 (혹은 그대로 둬도 됨)
                existing_quest.completed_at = now
    
    # 3. 아예 기록이 없는 경우 -> 신규 생성
    else:
        new_user_quest = UserQuest(
            user_id=user_id,
            quest_id=daily_quest.id,
            status=QuestStatus.COMPLETED,
            completed_at=now
        )
        db.add(new_user_quest)
    
    db.commit()
    
    # 4. 연쇄 퀘스트 확인 제거 (보상 수령 시에만 업데이트하도록 변경)
    # attendance_reward = check_weekly_attendance(db, user_id)
    
    message = "출석 퀘스트 달성! '보상 받기' 버튼을 눌러 경험치를 수령하세요."
    if attendance_reward and not attendance_reward.get("already_completed"):
        message += f" | {attendance_reward['quest_title']}도 달성되었습니다!"
 
    return {
        "already_completed": False,
        "exp_gained": 0,
        "attendance_reward": attendance_reward,
        "current_level": avatar.level,
        "current_exp": avatar.exp,
        "message": message
    }

# ------------------------------------------------------------------
# [Core] 퀘스트 달성 처리 (Complete) - [FIXED]
# ------------------------------------------------------------------
def complete_quest_by_title(db: Session, user_id: int, quest_title: QuestTitle) -> Optional[Dict[str, Any]]:
    quest = db.query(Quest).filter(
        Quest.title == quest_title,
        Quest.is_active == True
    ).first()
    
    if not quest:
        return None
    
    today = datetime.now(timezone.utc).date()
    
    # 상태 조건 없이 조회
    existing_quest = db.query(UserQuest).filter(
        UserQuest.user_id == user_id,
        UserQuest.quest_id == quest.id
    ).first() 
    
    if existing_quest:
        last_completed = existing_quest.completed_at.date() if existing_quest.completed_at else None
        
        freq_str = str(quest.frequency.value if hasattr(quest.frequency, 'value') else quest.frequency)
        if "." in freq_str: freq_str = freq_str.split(".")[-1]

        # [DAILY]
        if "DAILY" in freq_str:
            if existing_quest.status == QuestStatus.CLAIMED:
                if last_completed == today:
                    # 이미 완료 및 수령함 -> 변경 없음
                    return {"already_completed": True, "message": "오늘 이미 완료한 퀘스트입니다."}
                else:
                    # 날짜 지남 -> 리셋
                    existing_quest.status = QuestStatus.COMPLETED
                    existing_quest.completed_at = datetime.now(timezone.utc)
            else:
                # COMPLETED, NOT_STARTED 등 -> 날짜 갱신
                existing_quest.status = QuestStatus.COMPLETED
                existing_quest.completed_at = datetime.now(timezone.utc)
        
        # [WEEKLY]
        elif "WEEKLY" in freq_str and last_completed:
            current_year, current_week, _ = today.isocalendar()
            last_year, last_week, _ = last_completed.isocalendar()
            
            if existing_quest.status == QuestStatus.CLAIMED:
                if current_year == last_year and current_week == last_week:
                    return {"already_completed": True, "message": "이번 주에 이미 완료한 퀘스트입니다."}
                else:
                    existing_quest.status = QuestStatus.COMPLETED
                    existing_quest.completed_at = datetime.now(timezone.utc)
            else:
                existing_quest.status = QuestStatus.COMPLETED
                existing_quest.completed_at = datetime.now(timezone.utc)

        # [ONE TIME 등 기타]
        else:
             if existing_quest.status != QuestStatus.CLAIMED:
                 existing_quest.status = QuestStatus.COMPLETED
                 existing_quest.completed_at = datetime.now(timezone.utc)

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

# ------------------------------------------------------------------
# [Core] 퀘스트 보상 수령 (Claim)
# ------------------------------------------------------------------
def claim_quest_reward(db: Session, user_id: int, quest_id: int) -> Dict[str, Any]:
    print(f"🕵️ [Claim] User {user_id} -> Quest {quest_id}")

    user_quest = db.query(UserQuest).filter(
        UserQuest.user_id == user_id,
        UserQuest.quest_id == quest_id
    ).first()

    if not user_quest:
        return {"success": False, "message": "퀘스트 기록이 없습니다."}

    status_str = str(user_quest.status.value if hasattr(user_quest.status, 'value') else user_quest.status)
    if "." in status_str: status_str = status_str.split(".")[-1]

    if status_str == "CLAIMED":
        return {"success": False, "message": "이미 보상을 수령했습니다."}
    
    if status_str != "COMPLETED":
        return {"success": False, "message": "아직 퀘스트 조건을 달성하지 못했습니다."}

    from app.crud import crud_avatar
    avatar = crud_avatar.get_avatar_by_user_id(db, user_id)
    if not avatar:
        return {"success": False, "message": "아바타를 찾을 수 없습니다."}

    quest = db.query(Quest).filter(Quest.id == quest_id).first()
    
    try:
        old_level = avatar.level
        avatar_service.add_experience(db, avatar, quest.exp_reward)
        
        user_quest.status = QuestStatus.CLAIMED
        db.commit()

        # 만약 데일리 출석체크 보상을 받았다면, 주간 출석 퀘스트 즉시 업데이트
        if quest.title == QuestTitle.DAILY_CHECKIN:
            check_weekly_attendance(db, user_id)
            
        db.refresh(avatar)

        return {
            "success": True,
            "exp_gained": quest.exp_reward,
            "old_level": old_level,
            "new_level": avatar.level,
            "new_exp": avatar.exp,
            "max_exp": avatar_service.get_required_exp(avatar.level),
            "status": "CLAIMED"
        }
    except Exception as e:
        print(f"❌ [Claim Error] {e}")
        db.rollback()
        return {"success": False, "message": "보상 처리 중 오류가 발생했습니다."}

# ------------------------------------------------------------------
# [Helper] 방명록 퀘스트 체크
# ------------------------------------------------------------------
def check_guestbook_quest_achievements(db: Session, user_id: int) -> Optional[Dict[str, Any]]:
    quest = db.query(Quest).filter(
        Quest.title == QuestTitle.GUESTBOOK_THREE_TIMES,
        Quest.is_active == True
    ).first()
    
    if not quest:
        return None

    now = datetime.now(timezone.utc)
    monday = get_monday_of_week_kst(now)

    already_done = db.query(UserQuest).filter(
        UserQuest.user_id == user_id,
        UserQuest.quest_id == quest.id,
        UserQuest.status.in_([QuestStatus.COMPLETED, QuestStatus.CLAIMED]),
        UserQuest.completed_at >= monday
    ).first()

    if already_done:
        return None

    from app.models.guestbook import Guestbook
    count = db.query(Guestbook).filter(
        Guestbook.author_id == user_id,
        Guestbook.created_at >= monday
    ).count()

    if count >= 3:
        return complete_quest_by_title(db, user_id, QuestTitle.GUESTBOOK_THREE_TIMES)
        
    return None