from sqlalchemy.orm import Session
from app.models.quest import Quest, UserQuest, QuestStatus, QuestTitle
from app.services.github_client import GithubClient
from app.core.security import decrypt_token
from langchain_openai import ChatOpenAI
from app.core.config import settings
from datetime import datetime, timezone
import json
import logging

logger = logging.getLogger(__name__)

async def get_or_create_daily_blog_challenge(db: Session, user) -> dict:
    """
    데일리 블로그 챌린지 퀘스트를 조회하거나 생성합니다.
    """
    # 1. 퀘스트 마스터 테이블에서 정보 조회
    quest = db.query(Quest).filter(
        Quest.title == QuestTitle.DAILY_BLOG_CHALLENGE
    ).first()
    
    if not quest:
        logger.error("DAILY_BLOG_CHALLENGE quest not found in master table.")
        return {"error": "Quest configuration missing"}

    today = datetime.now(timezone.utc).date()
    
    # 2. 유저의 오늘 퀘스트 기록 확인
    user_quest = db.query(UserQuest).filter(
        UserQuest.user_id == user.id,
        UserQuest.quest_id == quest.id
    ).order_by(UserQuest.created_at.desc()).first()

    # 이미 완료한 경우
    if user_quest and user_quest.status == QuestStatus.COMPLETED:
        if user_quest.completed_at and user_quest.completed_at.date() == today:
            return {
                "status": "COMPLETED",
                "message": "오늘의 챌린지를 이미 완료했습니다! 내일 봐요! 💝",
                "exp_reward": quest.exp_reward
            }

    # 이미 진행 중인 주제가 오늘 생성된 것이라면 그대로 반환
    if user_quest and user_quest.ai_suggestion and user_quest.created_at.date() == today:
        return {
            "status": user_quest.status,
            "suggestion": user_quest.ai_suggestion,
            "exp_reward": quest.exp_reward
        }

    # 3. 새로운 주제 생성 (새 레코드 또는 오늘 첫 생성)
    logger.info(f"Generating new daily blog challenge for user {user.id}")
    
    try:
        # 가상의 기술 스택 추출 (추후 github_client 로직 고도화 가능)
        tech_stack = ["Python", "JavaScript", "SQL"] # Default fallback
        
        try:
            token = decrypt_token(user.github_access_token)
            async with GithubClient(token) as client:
                repos = await client.fetch_my_repos()
                if repos:
                    # 최근 수정된 레포지토리의 언어 정보를 가져와볼 수 있음
                    # 여기서는 간단하게 첫 번째 레포 정보를 참고하는 척
                    repo_name = repos[0]["full_name"]
                    tech_stack_info = await client.analyze_tech_stack(repo_name, repos[0].get("default_branch", "main"))
                    # TODO: tech_stack_info에서 키워드 추출 로직 보강 가능
        except Exception as ge:
            logger.warning(f"Failed to fetch real tech stack, using defaults: {ge}")

        # AI 주제 생성
        suggestion = await _generate_ai_topic(tech_stack)
        
        # 4. DB 저장
        if not user_quest or user_quest.created_at.date() != today:
            # 새로운 레코드 생성 (매일 하나씩)
            user_quest = UserQuest(
                user_id=user.id,
                quest_id=quest.id,
                status=QuestStatus.IN_PROGRESS,
                ai_suggestion=suggestion
            )
            db.add(user_quest)
        else:
            # 기존 레코드 업데이트 (오늘 이미 생성했었으나 suggestion이 없었을 경우 대비)
            user_quest.ai_suggestion = suggestion
            user_quest.status = QuestStatus.IN_PROGRESS
            
        db.commit()
        db.refresh(user_quest)
        
        return {
            "status": user_quest.status,
            "suggestion": user_quest.ai_suggestion,
            "exp_reward": quest.exp_reward
        }

    except Exception as e:
        logger.error(f"Error generating daily challenge: {e}")
        db.rollback()
        return {"error": "Failed to generate challenge"}

async def _generate_ai_topic(tech_stack: list) -> dict:
    """OpenAI API를 사용하여 블로그 주제 테마를 생성합니다."""
    llm = ChatOpenAI(
        model=settings.OPENAI_MODEL_NAME,
        api_key=settings.OPENAI_API_KEY,
        base_url=settings.OPENAI_API_BASE,
        temperature=0.7
    )
    
    prompt = f"""
당신은 개발자 성장을 돕는 'Eggit' 서비스의 AI 멘토입니다.
사용자의 기술 스택({", ".join(tech_stack)})을 기반으로, 오늘 개발 블로그에 쓰기 좋은 주제 1개를 추천해주세요.

요구사항:
1. 사용자가 방금 커밋한 코드를 리뷰했다는 느낌을 주는 친근한 말투(해요체)로 작성하세요.
2. 초보자도 30분 내에 쓸 수 있는 가벼우면서도 실용적인 주제여야 합니다.
3. '트러블슈팅'이나 '새로 배운 점' 위주로 제안하세요.

다음 JSON 형식으로만 응답하세요:
{{
  "topic": "주제 요약 (한 문장)",
  "title": "추천하는 블로그 제목",
  "keywords": ["키워드1", "키워드2", "키워드3"],
  "message": "사용자에게 전하는 꼬드기는 멘트 (예: '방금 작성하신 코드가 참 깔끔하네요! 이 로직을 블로그로 공유해보면 어떨까요?')"
}}
"""
    
    response = await llm.ainvoke(prompt)
    try:
        # 마크다운 태그 제거 시도
        content = response.content.strip()
        if content.startswith("```json"):
            content = content[7:-3].strip()
        elif content.startswith("```"):
            content = content[3:-3].strip()
            
        return json.loads(content)
    except Exception as e:
        logger.error(f"AI JSON parsing error: {e}, content: {response.content}")
        return {
            "topic": "나만의 개발 일지 작성하기",
            "title": "오늘의 개발 삽질과 깨달음",
            "keywords": ["TIL", "개발일기", "성장"],
            "message": "어떤 내용이라도 좋아요. 오늘 배운 작은 것 하나를 기록으로 남겨보세요!"
        }
