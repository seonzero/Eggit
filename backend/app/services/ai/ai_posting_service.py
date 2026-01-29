import logging
import json
from langchain_openai import ChatOpenAI
from langchain_core.prompts import ChatPromptTemplate
from app.core.config import settings

# [Working Pattern] Pydantic 모델 및 빌더
from app.schemas.blog import GeneratedContentResponse
from app.services.github.github_context_builder import GithubContextBuilder

logger = logging.getLogger(__name__)

class AiPostingService:
    """
    [AiPostingService]
    - LangChain Structured Output 패턴 적용 (안정적 파싱)
    - 입력 데이터 크기 제한 로직 통합 (Token Limit 방지)
    """

    def __init__(self, token: str):
        self.token = token
        
        # 1. LLM 초기화
        self.llm = ChatOpenAI(
            model=settings.OPENAI_MODEL_NAME, # "gpt-4o" 등
            api_key=settings.OPENAI_API_KEY,
            temperature=0.7,
            max_tokens=4000
        )
        
        # 2. Structured Output 설정 (Pydantic 강제)
        self.structured_llm = self.llm.with_structured_output(GeneratedContentResponse)

    async def generate_post(self, req: dict) -> GeneratedContentResponse:
        repo_name = req['source_repo']
        period = req['period_days']
        template_type = req['template_type']
        user_prompt = req.get('user_prompt', '')
        selected_category = req.get('selected_category', 'General')

        logger.info(f"🚀 [AiPosting] Starting generation for {repo_name} (Period: {period} days)")

        # ---------------------------------------------------------
        # 1. GitHub 데이터 수집
        # ---------------------------------------------------------
        builder = GithubContextBuilder(self.token, repo_name)
        context = await (
            builder
            .set_period(period)
            .with_diffs()
            .with_features()
            .with_tech_stack()
            .build()
        )
        
        # Context 안전장치
        if 'repo_name' not in context:
            context['repo_name'] = repo_name

        # ---------------------------------------------------------
        # 2. 데이터 전처리 및 크기 강제 제한 (Truncation Logic)
        # ---------------------------------------------------------
        
        # (1) Tech Stack 처리
        tech_stack_raw = context.get('tech_stack', [])
        if isinstance(tech_stack_raw, list):
            tech_stack = ', '.join(tech_stack_raw)
        else:
            tech_stack = str(tech_stack_raw)

        # (2) Detailed Changes & Feature Summary 문자열 변환
        detailed_changes = context.get('detailed_changes', 'No changes')
        feature_summary = context.get('feature_summary', 'No summary')
        
        if isinstance(detailed_changes, (set, list)):
            detailed_changes = '\n'.join(str(item) for item in detailed_changes)
        else:
            detailed_changes = str(detailed_changes)
            
        if isinstance(feature_summary, (set, list)):
            feature_summary = '\n'.join(str(item) for item in feature_summary)
        else:
            feature_summary = str(feature_summary)

        # (3) [CRITICAL] 페이로드 크기 제한 적용
        # 토큰 제한을 피하기 위해 과도하게 긴 변경사항은 잘라냅니다.
        MAX_CHANGES_LENGTH = 8000   # 약 8KB (한글 기준 약 3~4천 자)
        MAX_SUMMARY_LENGTH = 3000   # 약 3KB
        
        if len(detailed_changes) > MAX_CHANGES_LENGTH:
            original_len = len(detailed_changes)
            detailed_changes = detailed_changes[:MAX_CHANGES_LENGTH] + "\n\n...(내용 생략됨: 변경사항이 너무 많습니다)"
            logger.warning(f"⚠️ detailed_changes truncated: {original_len} -> {MAX_CHANGES_LENGTH}")
        
        if len(feature_summary) > MAX_SUMMARY_LENGTH:
            original_len = len(feature_summary)
            feature_summary = feature_summary[:MAX_SUMMARY_LENGTH] + "\n\n...(내용 생략됨)"
            logger.warning(f"⚠️ feature_summary truncated: {original_len} -> {MAX_SUMMARY_LENGTH}")

        # ---------------------------------------------------------
        # 3. 프롬프트 구성 (최적화된 버전)
        # ---------------------------------------------------------
        system_prompt_text = self._get_system_prompt_text(template_type)
        
        human_template = """
        [Target Repository]: {repo_name}
        [Tech Stack]: {tech_stack}
        [Target Category]: {category}
        
        [Recent Changes (Diffs)]:
        {detailed_changes}
        
        [Project Structure]:
        {feature_summary}
        
        [User's Request]:
        "{user_prompt}"
        
        Based on the changes above, generate the blog post content matching the schema.
        """

        prompt = ChatPromptTemplate.from_messages([
            ("system", system_prompt_text),
            ("human", human_template),
        ])

        # ---------------------------------------------------------
        # 4. Chain 실행 및 결과 반환
        # ---------------------------------------------------------
        chain = prompt | self.structured_llm

        try:
            # 호출 파라미터 준비
            invoke_params = {
                "repo_name": context.get('repo_name'),
                "tech_stack": tech_stack,
                "category": selected_category,
                "detailed_changes": detailed_changes,
                "feature_summary": feature_summary,
                "user_prompt": user_prompt
            }
            
            # [Debug] 실제 페이로드 사이즈 체크 (로그용)
            payload_check = json.dumps(invoke_params, ensure_ascii=False)
            logger.debug(f"📦 Final Payload Size: {len(payload_check)} bytes")

            # AI 호출
            result: GeneratedContentResponse = await chain.ainvoke(invoke_params)
            
            logger.info(f"✅ AI Generation Success: {len(result.markdown_template)} chars")
            return result

        except Exception as e:
            logger.error(f"❌ AI Generation Failed: {e}")
            import traceback
            logger.error(traceback.format_exc())
            
            # 실패 시 Fallback 응답
            return GeneratedContentResponse(
                recommended_topics=[{"title": "Error", "reason": "Generation failed due to overflow or timeout"}],
                key_concepts=[],
                code_examples=[],
                markdown_template=f"# 생성 실패\n\nAI 요청 처리 중 오류가 발생했습니다.\n입력 데이터가 너무 많거나 일시적인 오류일 수 있습니다.\n\nError Details: {str(e)}"
            )

    def _get_system_prompt_text(self, template_type: str) -> str:
        """
        시스템 프롬프트 (Pydantic이 포맷을 관리하므로 내용은 역할 정의에 집중)
        """
        role_def = "You are a Senior Developer and Technical Writer."
        style_guide = ""

        if template_type == "tech_blog":
            style_guide = """
            [Style]: "DevLog" / Technical Essay.
            - Focus on: What problem was solved, The logic behind the solution, and What was learned.
            - Tone: Professional, slightly personal, and friendly.
            """
        elif template_type == "docs":
            role_def = "You are a Documentation Engineer."
            style_guide = """
            [Style]: Official Documentation / Usage Guide.
            - Focus on: How to use the features, API Parameters, and Installation/Setup.
            - Tone: Objective, Concise, and Clear.
            """

        return f"""
        {role_def}
        Your task is to write a blog post in **Korean (한국어)** based on the provided code context.

        {style_guide}
        
        IMPORTANT: Populate the output fields rich and detailed.
        For 'markdown_template', write a full-length article with Introduction, Code, and Conclusion.
        """