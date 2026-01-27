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
            print("ℹ️ Quest 'Daily Check-in' already exists.")

        # 3. 블로그 포스팅 작성 퀘스트
        quest_blog = db.query(Quest).filter(Quest.title == "블로그 포스팅 작성").first()
        if not quest_blog:
            print("✨ Creating '블로그 포스팅 작성' Quest...")
            new_quest_blog = Quest(
                title="블로그 포스팅 작성",
                description="매일 블로그 포스팅을 작성하면 경험치를 획득합니다.",
                exp_reward=15,
                frequency=QuestFrequency.DAILY,
                is_active=True
            )
            db.add(new_quest_blog)
            db.commit()
            print("✅ Quest '블로그 포스팅 작성' created!")
        else:
            print("ℹ️ Quest '블로그 포스팅 작성' already exists.")

        # 4. 기술 문서(Docs) 작성 퀘스트
        quest_doc = db.query(Quest).filter(Quest.title == "기술 문서(Docs) 작성").first()
        if not quest_doc:
            print("✨ Creating '기술 문서(Docs) 작성' Quest...")
            new_quest_doc = Quest(
                title="기술 문서(Docs) 작성",
                description="기술 문서를 작성하고 지식을 공유하세요.",
                exp_reward=20,
                frequency=QuestFrequency.DAILY,
                is_active=True
            )
            db.add(new_quest_doc)
            db.commit()
            print("✅ Quest '기술 문서(Docs) 작성' created!")
        else:
            print("ℹ️ Quest '기술 문서(Docs) 작성' already exists.")

        # 5. 친구 블로그 방문 퀘스트
        quest_visit = db.query(Quest).filter(Quest.title == "친구 블로그 방문").first()
        if not quest_visit:
            print("✨ Creating '친구 블로그 방문' Quest...")
            new_quest_visit = Quest(
                title="친구 블로그 방문",
                description="친구의 블로그를 방문하여 소통하세요.",
                exp_reward=5,
                frequency=QuestFrequency.DAILY,
                is_active=True
            )
            db.add(new_quest_visit)
            db.commit()
            print("✅ Quest '친구 블로그 방문' created!")
        else:
            print("ℹ️ Quest '친구 블로그 방문' already exists.")
    except Exception as e:
        print(f"❌ Error creating quest: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    init_force()
