from app.db.session import SessionLocal
from app.models.quest import Quest, QuestTitle, QuestFrequency

def init_default_quests():
    """기본 퀘스트 데이터 동기화 (Upsert 방식)"""
    
    db = SessionLocal()
    try:
        # 퀘스트 데이터 정의
        default_quests_data = [
            {
                "title": QuestTitle.DAILY_CHECKIN,
                "description": "매일 로그인하면 경험치를 획득합니다.",
                "exp_reward": 10,
                "frequency": QuestFrequency.DAILY
            },
            {
                "title": QuestTitle.TECH_BLOG_CUSTOM,
                "description": "Tech Blog 또는 Custom 템플릿으로 새 글을 작성하세요.",
                "exp_reward": 30,
                "frequency": QuestFrequency.DAILY
            },
            {
                "title": QuestTitle.PROJECT_DOC,
                "description": "Project Doc 템플릿으로 새 문서를 작성하세요.",
                "exp_reward": 30,
                "frequency": QuestFrequency.DAILY
            },
            {
                "title": QuestTitle.VISIT_FRIEND_BLOG,
                "description": "친구의 블로그를 방문하여 글을 읽어보세요.",
                "exp_reward": 10,
                "frequency": QuestFrequency.DAILY
            },
            {
                "title": QuestTitle.THREE_DAY_STREAK,
                "description": "3일 연속으로 출석체크를 완료하세요.",
                "exp_reward": 100,
                "frequency": QuestFrequency.WEEKLY
            },
            {
                "title": QuestTitle.COMMIT_FIVE_TIMES,
                "description": "이번 주에 5번 이상 커밋하세요.",
                "exp_reward": 100,
                "frequency": QuestFrequency.WEEKLY
            },
            {
                "title": QuestTitle.DAILY_BLOG_CHALLENGE,
                "description": "AI가 추천해준 주제로 블로그를 작성하고 선물 상자를 받으세요! (퀘스트를 받으려면 선물 상자를 누르세요)",
                "exp_reward": 30,
                "frequency": QuestFrequency.DAILY
            }
        ]

        print("🔄 Syncing default quests...")
        
        # Upsert 로직 (기존 ID 유지, 내용만 업데이트)
        for q_data in default_quests_data:
            existing_quest = db.query(Quest).filter(Quest.title == q_data["title"]).first()

            if existing_quest:
                existing_quest.description = q_data["description"]
                existing_quest.exp_reward = q_data["exp_reward"]
                existing_quest.frequency = q_data["frequency"]
                existing_quest.is_active = True
                print(f"  [UPDATE] {q_data['title']}")
            else:
                new_quest = Quest(**q_data, is_active=True)
                db.add(new_quest)
                print(f"  [CREATE] {q_data['title']}")

        db.commit()
        print("✅ Quest synchronization complete!")

    except Exception as e:
        print(f"❌ Error during initialization: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    print("🚀 Initializing Quest Data...")
    init_default_quests()
