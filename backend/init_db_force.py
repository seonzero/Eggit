from app.db.session import engine, SessionLocal
from app.models.base import Base
# 모든 모델 import (중요!)
from app.models.user import User
from app.models.avatar import Avatar, AvatarMeta
from app.models.quest import Quest, QuestFrequency, UserQuest
from app.models.friend import Friendship
from app.models.chat import ChatMessage

def init_force():
    # 1. 테이블 생성 → Alembic이 이미 처리하므로 주석 처리
    # (docker-compose.yml에서 'alembic upgrade head'가 먼저 실행됨)
    # print("🛠 Creating all tables...")
    # Base.metadata.create_all(bind=engine)
    # print("✅ Tables created!")

    # 2. Default Quests 추가
    db = SessionLocal()
    try:
        from app.models.quest import QuestFrequency
        
        default_quests = [
            {
                "title": "Daily Check-in",
                "description": "매일 로그인하면 경험치를 획득합니다.",
                "exp_reward": 10,
                "frequency": QuestFrequency.DAILY
            },
            {
                "title": "Send a Message",
                "description": "친구에게 메시지를 보내보세요.",
                "exp_reward": 15,
                "frequency": QuestFrequency.DAILY
            },
            {
                "title": "Write a Post",
                "description": "새로운 블로그 포스트를 작성하세요.",
                "exp_reward": 30,
                "frequency": QuestFrequency.DAILY
            },
            {
                "title": "Commit Today",
                "description": "오늘의 잔디를 심으세요.",
                "exp_reward": 50,
                "frequency": QuestFrequency.DAILY
            }
        ]

        for q_data in default_quests:
            quest = db.query(Quest).filter(Quest.title == q_data["title"]).first()
            if not quest:
                print(f"✨ Creating {q_data['title']} Quest...")
                new_quest = Quest(
                    title=q_data["title"],
                    description=q_data["description"],
                    exp_reward=q_data["exp_reward"],
                    frequency=q_data["frequency"],
                    is_active=True
                )
                db.add(new_quest)
                print(f"✅ {q_data['title']} Quest created!")
            else:
                print(f"ℹ️ {q_data['title']} Quest already exists.")
        
        db.commit()
    except Exception as e:
        print(f"❌ Error creating quests: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    init_force()
