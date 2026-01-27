import os
from langchain.chat_models import init_chat_model
from app.core.config import settings  # 위에서 설정한 Settings import

def test_ai_connection():
    # 1. Pydantic 설정을 통해 환경변수가 제대로 로드되었는지 확인 (디버깅용)
    # 실제 LangChain은 os.environ을 참조하므로 명시적으로 세팅해주는 것이 안전합니다.
    os.environ["OPENAI_API_KEY"] = settings.OPENAI_API_KEY
    os.environ["OPENAI_API_BASE"] = settings.OPENAI_API_BASE

    # 2. 모델 초기화
    model = init_chat_model(
        settings.OPENAI_MODEL_NAME, 
        model_provider="openai"
    )

    # 3. 테스트 요청
    try:
        response = model.invoke("Hello! 한국어로 '연결 성공'이라고 말해줘.")
        print(f"✅ AI 응답: {response.content}")
        return response.content
    except Exception as e:
        print(f"❌ AI 연결 실패: {e}")
        return None

if __name__ == "__main__":
    test_ai_connection()