from typing import Dict, Any
from app.schemas.blog import BlogSkeletonResponse, ConceptCard, CodeSnippet

class BlogGenerator:
    def __init__(self):
        # API 키나 모델 로딩 없이 그냥 초기화
        pass

    async def generate_template(self, context_data: Dict[str, Any], user_intent: str) -> BlogSkeletonResponse:
        """
        [TEST MODE] 실제 AI 호출 대신 고정된 더미 데이터를 반환합니다.
        """
        
        # 1초 정도 대기하는 척 (비동기 테스트용)
        import asyncio
        await asyncio.sleep(1)

        # 더미 응답 생성
        dummy_response = BlogSkeletonResponse(
            recommended_titles=[
                "Eggit 프로젝트: 자동화의 시작 (Test)",
                "Celery와 함께하는 비동기 처리 정복기",
                "FastAPI 백엔드 구조 잡기"
            ],
            markdown_skeleton="""# Eggit 프로젝트 개발기

## 1. 프로젝트 소개
(여기에 내용을 입력하세요)

## 2. 기술적 도전
## 3. 해결 및 성과
- 비동기 워커가 정상적으로 동작함을 확인했습니다.
""",
            concepts=[
                ConceptCard(
                    keyword="Celery Worker",
                    description="분산 메시지 큐 시스템으로, 무거운 작업을 백그라운드에서 처리합니다.",
                    difficulty="Intermediate"
                ),
                ConceptCard(
                    keyword="AsyncIO",
                    description="Python의 비동기 프로그래밍 라이브러리입니다.",
                    difficulty="Advanced"
                )
            ],
            snippets=[
                CodeSnippet(
                    file_path="app/worker.py",
                    code="def task_test():\n    return 'Hello World'",
                    explanation="Celery 작업 정의 예시입니다.",
                    language="python"
                )
            ]
        )

        return dummy_response