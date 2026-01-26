from pydantic import BaseModel, Field, EmailStr, field_validator
from datetime import datetime
from typing import Optional, List
import re

# =================================================================
# 1. 공통 응답 스키마 (Response)
# =================================================================
class BlogDeployResponse(BaseModel):
    """블로그 생성 요청에 대한 응답"""
    task_id: str = Field(..., description="Celery 비동기 작업 ID")
    status: str = Field(..., description="현재 상태 (processing, success, failed)")
    message: str = Field(..., description="응답 메시지")
    result_url: Optional[str] = Field(None, description="배포될 블로그 예상 URL")

# =================================================================
# [공통] 테마 설정 모델 (수정됨)
# =================================================================
class ThemeSettings(BaseModel):
    """
    사용자 커스텀 색상 설정 (6 Key Color Palette)
    Chirpy 테마의 SCSS 로직에 주입될 6가지 핵심 변수입니다.
    """
# 폰트
    font_import_url: Optional[str] = Field(None)
    font_family_base: Optional[str] = Field(None)

    # [5가지 핵심 팔레트]
    # 1. 메인 배경 (body, topbar)
    main_bg: str = Field("#f0f8ff", description="메인 배경색")
    
    # 2. 사이드바 배경
    sidebar_bg: str = Field("#2c3e50", description="사이드바 배경색")
    
    # 3. 사이드바 텍스트 (Titles, Labels)
    sidebar_text: str = Field("#ffffff", description="사이드바 텍스트색")
    
    # 4. 활성화 포인트 (Accent, Link, TOC) - 변수명 active_color로 변경
    active_color: str = Field("#00cd1b", description="포인트 활성색")
    
    # 5. 카드 배경 (Content Box)
    card_bg: str = Field("#ffffff", description="카드 배경색")

    @field_validator('main_bg', 'sidebar_bg', 'sidebar_text', 'active_color', 'card_bg')
    def validate_hex_color(cls, v):
        if not re.match(r"^#(?:[0-9a-fA-F]{3}){1,2}$", v):
            raise ValueError('색상 코드는 #RRGGBB 형식이어야 합니다.')
        return v

# =================================================================
# 2. 메인 기술 블로그 생성 요청 (Chirpy)
# =================================================================
class BlogCreateMain(BaseModel):
    """메인 기술 블로그(Chirpy) 생성 요청 DTO"""
    
    blog_title: str = Field(..., min_length=2, max_length=50, description="블로그 메인 제목")
    blog_tagline: Optional[str] = Field("My Tech Blog", max_length=100)
    
    description: Optional[str] = Field(
        "A technical blog about development.", 
        description="블로그 설명 (SEO Meta Description)"
    )

    author_name: Optional[str] = Field(None, description="작성자 이름")
    author_email: Optional[EmailStr] = Field(None, description="작성자 이메일")

    # 커스텀 테마 설정 (위에서 정의한 ThemeSettings 사용)
    theme_settings: Optional[ThemeSettings] = Field(
        default_factory=ThemeSettings, 
        description="사용자 정의 테마 설정"
    )

    github_username: str = Field(..., description="GitHub 사용자명")


# =================================================================
# 3. 문서 사이트 생성 요청 (Docs)
# =================================================================
class BlogCreateDocs(BaseModel):
    """
    Just the Docs 테마 블로그 생성 요청 DTO
    """
    target_repo: str = Field(..., pattern=r"^[\w-]+/[\w.-]+$")
    project_name: str = Field(..., min_length=2, max_length=50)
    description: Optional[str] = Field(None)

    theme_settings: Optional[ThemeSettings] = Field(
        default_factory=ThemeSettings,
        description="색상 커스터마이징 설정"
    )

    @field_validator('target_repo')
    def validate_repo_format(cls, v):
        if '/' not in v:
            raise ValueError('레포지토리 형식은 "username/repo-name" 이어야 합니다.')
        return v


# =================================================================
# 4. AI 블로그 포스팅 생성 기능
# =================================================================
class BlogPostGenerationRequest(BaseModel):
    target_repo: str = Field(..., pattern=r"^[\w-]+/[\w.-]+$", description="분석할 레포지토리 (owner/repo)")
    branch: str = Field("main", description="분석할 브랜치 명")
    
    # [수정됨] start_date, end_date 제거 -> period_days 추가
    period_days: int = Field(3, description="분석 기간 (1, 3, 7일 중 선택)")
    
    user_intent: Optional[str] = Field(None, description="작성 의도")

    @field_validator('target_repo')
    def validate_repo_format(cls, v):
        if '/' not in v:
            raise ValueError('레포지토리 형식은 "username/repo-name" 이어야 합니다.')
        return v

    # [New] 기간 유효성 검사 추가
    @field_validator('period_days')
    def validate_period(cls, v):
        if v not in [1, 3, 7]:
            raise ValueError('기간은 1, 3, 7일 중 하나여야 합니다.')
        return v

class CodeSnippet(BaseModel):
    file_path: str = Field(..., description="파일 경로")
    code: str = Field(..., description="코드 내용")
    explanation: str = Field(..., description="설명")
    language: str = Field("python", description="언어")

class ConceptCard(BaseModel):
    keyword: str = Field(..., description="키워드")
    description: str = Field(..., description="설명")
    difficulty: str = Field("Intermediate", description="난이도")

class BlogSkeletonResponse(BaseModel):
    recommended_titles: List[str] = Field(..., description="추천 제목")
    markdown_skeleton: str = Field(..., description="마크다운 뼈대")
    concepts: List[ConceptCard] = Field(..., description="개념 카드")
    snippets: List[CodeSnippet] = Field(..., description="코드 스니펫")
    commit_diffs: Optional[str] = Field(None, description="Diff Raw Text")

    class Config:
        json_schema_extra = {
            "example": {
                "recommended_titles": ["FastAPI 비동기 처리 정복기"],
                "markdown_skeleton": "# 제목\n\n내용...",
                "concepts": [{"keyword": "Celery", "description": "설명", "difficulty": "Intermediate"}],
                "snippets": [{"file_path": "main.py", "code": "print('hello')", "explanation": "테스트", "language": "python"}]
            }
        }