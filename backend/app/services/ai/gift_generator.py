import json
import asyncio
from langchain_openai import ChatOpenAI
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import JsonOutputParser
from app.core.config import settings
from app.services.github.github_client import GithubClient

class GiftGeneratorService:
    def __init__(self, token: str):
        self.gh = GithubClient(token)
        # 가벼운 모델 사용 (속도 및 비용 최적화)
        self.llm = ChatOpenAI(
            model="gpt-5-nano", 
            api_key=settings.OPENAI_API_KEY,
            temperature=0.7
        )

    async def generate_daily_gift(self, username: str, tech_stack: str) -> dict:
        """
        유저의 최근 활동을 분석하여 블로그 주제와 퀴즈를 생성
        """
        # 1. 최근 커밋 내역 조회 (최근 2일)
        commits = await self.gh.get_recent_commits(username, days=2)
        commit_summary = commits[:1000] if commits else "No recent commits. Focus on general tech stack."

        # 2. 프롬프트 구성
        system_prompt = "You are a personalized AI mentor for developers."
        
        human_prompt = f"""
        [User Context]
        Tech Stack: {tech_stack}
        Recent Activity: {commit_summary}

        [Goal]
        Generate a 'Daily Gift' containing:
        1. A blog post idea relevant to their recent work or tech stack.
        2. A multiple-choice technical quiz (4 options) to test their knowledge.

        [Output Format]
        Return ONLY valid JSON:
        {{
            "blog_item": {{ "title": "...", "outline": "..." }},
            "quiz_item": {{ 
                "question": "...", 
                "options": ["Option A", "Option B", "Option C", "Option D"], 
                "answer_idx": 0, 
                "explanation": "..." 
            }}
        }}
        """

        # 3. LLM 호출
        prompt = ChatPromptTemplate.from_messages([
            ("system", system_prompt),
            ("human", human_prompt),
        ])
        
        chain = prompt | self.llm | JsonOutputParser()
        
        try:
            result = await chain.ainvoke({})
            return result
        except Exception as e:
            print(f"❌ Gift Generation Failed: {e}")
            # 실패 시 기본값 (Fallback)
            return {
                "blog_item": {"title": "오늘의 회고", "outline": "오늘 배운 점을 정리해보세요."},
                "quiz_item": {
                    "question": "Git에서 변경사항을 스테이징 영역에 추가하는 명령어는?",
                    "options": ["git push", "git add", "git commit", "git pull"],
                    "answer_idx": 1,
                    "explanation": "git add 명령어를 사용합니다."
                }
            }