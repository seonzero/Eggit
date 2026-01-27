from sqlalchemy.orm import Session
from app.models.quest import Quest, UserQuest, QuestStatus
from app.services import avatar_service
from datetime import datetime, timezone
from typing import Optional, Dict, Any

def auto_check_in_user(db: Session, user_id: int) -> Optional[Dict[str, Any]]:
    """
    로그인 시 자동으로 Daily Check-in Quest를 처리하는 함수
    
    멱등성 보장: 같은 날 여러 번 호출해도 한 번만 보상
    
    Args:
        db: Database session
        user_id: 사용자 ID
        
    Returns:
        경험치 획득 정보 또는 None (이미 완료된 경우)
    """
    
    # 1. Daily Check-in Quest 찾기 (ID=1이라고 가정, 또는 title로 검색)
    daily_quest = db.query(Quest).filter(
        Quest.title == "Daily Check-in",
        Quest.is_active == True
    ).first()
    
    if not daily_quest:
        # Quest가 없으면 생성하지 않고 스킵 (관리자가 미리 생성해야 함)
        return None
    
    # 2. 오늘 날짜 (UTC 기준)
    today = datetime.now(timezone.utc).date()
    
    # 3. 오늘 이미 완료했는지 확인
    existing_quest = db.query(UserQuest).filter(
        UserQuest.user_id == user_id,
        UserQuest.quest_id == daily_quest.id,
        UserQuest.status == QuestStatus.COMPLETED
    ).first()
    
    # 날짜 비교: completed_at이 오늘이면 이미 완료
    if existing_quest and existing_quest.completed_at:
        completed_date = existing_quest.completed_at.date()
        if completed_date == today:
            # 이미 오늘 완료했음 -> 보상 없음
            return {
                "already_completed": True,
                "exp_gained": 0,
                "message": "오늘 이미 출석했습니다."
            }
    
    # 4. 아바타 정보 가져오기
    from app.crud import crud_avatar
    avatar = crud_avatar.get_avatar_by_user_id(db, user_id)
    
    if not avatar:
        # 아바타가 없으면 보상 지급 불가 (설문조사 미완료 상태)
        return None
    
    # 5. 경험치 지급 (avatar_service 사용)
    old_level = avatar.level
    old_exp = avatar.exp
    
    avatar_service.add_experience(db, avatar, daily_quest.exp_reward)
    
    # 6. UserQuest 레코드 생성 또는 업데이트
    if existing_quest:
        # 기존 레코드 업데이트 (재완료)
        existing_quest.status = QuestStatus.COMPLETED
        existing_quest.completed_at = datetime.now(timezone.utc)
    else:
        # 새 레코드 생성
        new_user_quest = UserQuest(
            user_id=user_id,
            quest_id=daily_quest.id,
            status=QuestStatus.COMPLETED,
            completed_at=datetime.now(timezone.utc)
        )
        db.add(new_user_quest)
    
    # 모든 변경사항 커밋 (avatar의 exp, level 변경사항 포함)
    db.commit()
    db.refresh(avatar)
    
    # 7. 결과 반환
    return {
        "already_completed": False,
        "exp_gained": daily_quest.exp_reward,
        "old_level": old_level,
        "new_level": avatar.level,
        "new_exp": avatar.exp,
        "message": f"출석 완료! +{daily_quest.exp_reward} EXP 획득"
    }
