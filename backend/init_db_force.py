from app.db.session import engine, SessionLocal
from app.models.base import Base
# 모든 모델 import (중요!)
from app.models.user import User
from app.models.avatar import Avatar, AvatarMeta
from app.models.quest import Quest, QuestFrequency, UserQuest
from app.models.friend import Friendship
from app.models.chat import ChatMessage

def init_force():
    # 1. 테이블 강제 생성
    print("🛠 Creating all tables...")
    Base.metadata.create_all(bind=engine)
    print("✅ Tables created!")

    # 2. Daily Quest 추가
    db = SessionLocal()
    try:
        quest = db.query(Quest).filter(Quest.title == "Daily Check-in").first()
        if not quest:
            print("✨ Creating Daily Check-in Quest...")
            new_quest = Quest(
                title="Daily Check-in",
                description="매일 로그인하면 경험치를 획득합니다.",
                exp_reward=10,
                frequency=QuestFrequency.DAILY,
                is_active=True
            )
            db.add(new_quest)
            db.commit()
            print("✅ Quest created!")
        else:
            print("ℹ️ Quest already exists.")
    except Exception as e:
        print(f"❌ Error creating quest: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    init_force()
