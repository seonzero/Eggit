# app/services/ai/blog_post_generator.py
from langchain_openai import ChatOpenAI
from langchain_core.prompts import ChatPromptTemplate
from app.core.config import settings
from app.schemas.blog_helper import BlogPostResponse

class AiBlogPostGenerator:
    def __init__(self):
        self.llm = ChatOpenAI(
            model="gpt-4o",
            api_key=settings.OPENAI_API_KEY,
            temperature=0.5,
        )
        self.structured_llm = self.llm.with_structured_output(BlogPostResponse)

    async def generate_post(self, context: dict, template_type: str) -> dict:
        
        # 1. 템플릿별 페르소나 설정
        if template_type == 'tech-blog':
            persona = "You are a Tech Blogger who writes engaging, narrative-driven technical articles. Focus on problem-solving, insights, and 'Lesson Learned'."
            style_guide = "Use a friendly but professional tone (해요체). Start with a hook (problem), explain the solution, and end with a retrospective."
        else: # docs
            persona = "You are a Technical Writer creating official documentation. Focus on clarity, accuracy, and usage instructions."
            style_guide = "Use a concise, dry, and objective tone (한다체). Focus on 'How-to', API Specs, and Architecture."

        # 2. 시스템 프롬프트
        system_prompt = f"""
        {persona}
        Your task is to analyze the provided Git Context (Commits, Diffs, PRs) and write a blog post in **Korean (한국어)**.
        
        [Style Guide]
        {style_guide}
        
        [Inputs to Analyze]
        1. **Commit History:** What actually changed?
        2. **Code Diffs:** Specific implementation details.
        3. **Tech Stack:** What tools were used.
        
        [Output Requirements]
        1. **Markdown Content:** Generate the full blog post body.
        2. **Structured Metadata:** Extract topics, concepts, and code examples separately for the UI.
        3. **Code Examples:** If the diff shows a complex function, simplify it into an educational example.
        """

        human_prompt = """
        [Repo Context]
        - Tech Stack: {tech_stack}
        - Recent Changes (Diffs): {diffs}
        - PR History: {prs}
        
        Generate the blog post components.
        """

        prompt = ChatPromptTemplate.from_messages([
            ("system", system_prompt),
            ("human", human_prompt),
        ])

        chain = prompt | self.structured_llm

        result = await chain.ainvoke({
            "tech_stack": context.get("tech_stack"),
            "diffs": context.get("detailed_changes"), # Diff 정보 중요
            "prs": context.get("pr_background")
        })
        
        return result.model_dump()