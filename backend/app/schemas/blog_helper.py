from pydantic import BaseModel, Field
from typing import List, Optional

# 1. 블로그 정보 조회용
class BlogInfo(BaseModel):
    repo_name: str
    title: str
    theme_type: str # 'chirpy' or 'just-the-docs' or 'unknown'
    categories: List[str] # 추출된 카테고리 목록

# 2. AI 생성 요청용
class BlogPostRequest(BaseModel):
    target_repo: str
    target_blog_repo: str # 업로드할 블로그 레포
    period_days: int # 1, 3, 7
    template_type: str # 'tech-blog' or 'docs'
    selected_category: str # 사용자가 선택하거나 새로 입력한 카테고리

# 3. AI 출력 구조 (Pydantic Output Parser용)
class BlogPostResponse(BaseModel):
    title_recommendations: List[str] = Field(description="블로그 제목 추천 3가지")
    topics: List[str] = Field(description="포스팅에서 다룰 핵심 주제 3가지")
    key_concepts: List[dict] = Field(description="사용된 기술/라이브러리 개념 설명 (예: {'name': 'FastAPI', 'desc': '...'}})")
    code_examples: List[dict] = Field(description="포스팅에 사용할 예제 코드 (예: {'title': 'JWT 구현', 'code': '...'})")
    markdown_content: str = Field(description="초안 마크다운 본문 (Front Matter 포함)")

# 4. 최종 포스팅 요청용
class FinalPostRequest(BaseModel):
    target_blog_repo: str
    category: str
    markdown_content: str
    file_name: str # 예: 2026-01-27-my-post.md