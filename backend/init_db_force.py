from sqlalchemy import text
from app.db.session import engine, SessionLocal
from app.models.base import Base
import app.models # 모든 모델을 Base에 등록하기 위해 세션용으로 import

def init_force():
    db = SessionLocal()
    try:
        # 0. Alembic 버전 강제 맞춤
        print("🔧 Adjusting Alembic version...")
        db.execute(text("CREATE TABLE IF NOT EXISTS alembic_version (version_num VARCHAR(32) NOT NULL, CONSTRAINT alembic_version_pkc PRIMARY KEY (version_num))"))
        db.execute(text("DELETE FROM alembic_version")) 
        db.execute(text("INSERT INTO alembic_version (version_num) VALUES ('a1b2c3d4e5f6')")) 
        db.commit()
        print("✅ Alembic version adjusted to 'a1b2c3d4e5f6'")

        # 1. 테이블 생성
        print("🛠 Creating all tables...")
        Base.metadata.create_all(bind=engine)
        print("✅ Tables created!")

        # 2. 기존 데이터 삭제 및 퀘스트 초기화 (Clean Start)
        print("🗑 Cleaning and initializing quest data...")
        from app.models.quest import Quest, UserQuest, QuestFrequency
        db.query(UserQuest).delete()
        db.query(Quest).delete()
        
        default_quests = [
            {
                "title": "Daily Check-in",
                "description": "매일 로그인하면 경험치를 획득합니다.",
                "exp_reward": 10,
                "frequency": QuestFrequency.DAILY
            },
            {
                "title": "Write Tech Blog or Custom",
                "description": "Tech Blog 또는 Custom 템플릿으로 새 글을 작성하세요.",
                "exp_reward": 30,
                "frequency": QuestFrequency.DAILY
            },
            {
                "title": "Write Project Doc",
                "description": "Project Doc 템플릿으로 새 문서를 작성하세요.",
                "exp_reward": 30,
                "frequency": QuestFrequency.DAILY
            },
            {
                "title": "Visit Friends' Blog",
                "description": "친구의 블로그를 방문하여 글을 읽어보세요.",
                "exp_reward": 10,
                "frequency": QuestFrequency.DAILY
            },
            {
                "title": "3-day streak",
                "description": "3일 연속으로 출석체크를 완료하세요.",
                "exp_reward": 100,
                "frequency": QuestFrequency.WEEKLY
            },
            {
                "title": "Commit 5 times",
                "description": "이번 주에 5번 이상 커밋하세요.",
                "exp_reward": 100,
                "frequency": QuestFrequency.WEEKLY
            }
        ]

        for q_data in default_quests:
            new_quest = Quest(
                title=q_data["title"],
                description=q_data["description"],
                exp_reward=q_data["exp_reward"],
                frequency=q_data["frequency"],
                is_active=True
            )
            db.add(new_quest)
            print(f"✨ Created {q_data['title']} Quest")
        
        db.commit()
        print("✅ Initialization complete!")

    except Exception as e:
        print(f"❌ Error during initialization: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    init_force()
