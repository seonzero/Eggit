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
# 2. 테마 설정 모델 (Chirpy vs Docs 분리)
# =================================================================

class BaseThemeSettings(BaseModel):
    """테마 설정 공통 베이스"""
    font_import_url: Optional[str] = Field(None, description="Google Fonts URL")
    font_family_base: Optional[str] = Field(None, description="CSS Font Family")

    @field_validator('*')
    @classmethod
    def validate_hex_color(cls, v, info):
        # 색상 관련 필드만 정규식 검사
        if isinstance(v, str) and v.startswith("#"):
            if not re.match(r"^#(?:[0-9a-fA-F]{3}){1,2}$", v):
                raise ValueError(f'{info.field_name}은(는) #RRGGBB 형식이어야 합니다.')
        return v

class ChirpyThemeSettings(BaseThemeSettings):
    """
    개인 기술 블로그(Chirpy)용 5가지 핵심 팔레트
    """
    main_bg: str = Field("#f0f8ff", description="메인 배경색")
    sidebar_bg: str = Field("#2c3e50", description="사이드바 배경색")
    sidebar_text: str = Field("#ffffff", description="사이드바 텍스트색")
    active_color: str = Field("#00cd1b", description="포인트 활성색 (링크, 버튼)")
    card_bg: str = Field("#ffffff", description="카드/콘텐츠 박스 배경색")

class DocsThemeSettings(BaseThemeSettings):
    """
    [수정됨] 문서 사이트(Just the Docs)용 3가지 핵심 팔레트
    """
    sidebar_bg: str = Field("#f5f6fa", description="사이드바 배경색 ($nav-background-color)")
    main_bg: str = Field("#ffffff", description="메인 컨텐츠 배경색 ($body-background-color)")
    link_color: str = Field("#7253ed", description="링크 및 포인트 색상 ($link-color)")


# =================================================================
# 3. 블로그 생성 요청 DTO
# =================================================================

class BlogCreateMain(BaseModel):
    """메인 기술 블로그(Chirpy) 생성 요청"""
    blog_title: str = Field(..., min_length=2, max_length=50)
    blog_tagline: Optional[str] = Field("My Tech Blog", max_length=100)
    description: Optional[str] = Field("A technical blog about development.")
    author_name: Optional[str] = Field(None)
    author_email: Optional[EmailStr] = Field(None)
    
    # Chirpy 전용 테마 설정 사용
    theme_settings: Optional[ChirpyThemeSettings] = Field(
        default_factory=ChirpyThemeSettings,
        description="Chirpy 테마 전용 설정"
    )
    github_username: str = Field(..., description="GitHub 사용자명")

class BlogCreateDocs(BaseModel):
    """
    [수정됨] 문서 사이트(Just the Docs) 생성 요청
    """
    target_repo: str = Field(..., pattern=r"^[\w-]+/[\w.-]+$")
    project_name: str = Field(..., min_length=2, max_length=50)
    description: Optional[str] = Field(None)

    # Docs 전용 테마 설정(3가지 색상) 사용
    theme_settings: Optional[DocsThemeSettings] = Field(
        default_factory=DocsThemeSettings,
        description="Just the Docs 전용 3색 설정"
    )

    @field_validator('target_repo')
    @classmethod
    def validate_repo_format(cls, v):
        if '/' not in v:
            raise ValueError('레포지토리 형식은 "username/repo-name" 이어야 합니다.')
        return v

# =================================================================
# 4. AI 블로그 포스팅 생성 기능
# =================================================================

class BlogPostGenerationRequest(BaseModel):
    """
    AI 기술 블로그 포스팅 뼈대 생성 요청
    """
    target_repo: str = Field(..., pattern=r"^[\w-]+/[\w.-]+$", description="분석할 레포지토리 (owner/repo)")
    branch: str = Field("main", description="분석할 브랜치 명")
    
    period_days: int = Field(3, description="분석 기간 (1, 3, 7일)")
    
    user_intent: Optional[str] = Field(None, description="작성 의도 (Prompt)")
    
    # [중요] 디버그 모드 필드 추가 (기본값 False)
    debug_mode: bool = Field(False, description="True일 경우 AI 호출 없이 데이터 수집 결과만 반환")

    @field_validator('target_repo')
    @classmethod
    def validate_repo_format(cls, v):
        if '/' not in v:
            raise ValueError('레포지토리 형식은 "username/repo-name" 이어야 합니다.')
        return v

    @field_validator('period_days')
    @classmethod
    def validate_period(cls, v):
        if v not in [1, 3, 7]:
            raise ValueError('기간은 1, 3, 7일 중 하나여야 합니다.')
        return v

# [New] 비동기 작업 응답용 공통 스키마 (API 문서화 용도)
class AsyncTaskResponse(BaseModel):
    task_id: str = Field(..., description="Celery Task ID")
    status: str = Field(..., description="작업 상태")
    message: str = Field(..., description="안내 메시지")


class CodeSnippet(BaseModel):
    file_path: str
    code: str
    explanation: str
    language: str = "python"

class ConceptCard(BaseModel):
    keyword: str
    description: str
    difficulty: str = "Intermediate"

class BlogSkeletonResponse(BaseModel):
    recommended_titles: List[str]
    markdown_skeleton: str
    concepts: List[ConceptCard]
    snippets: List[CodeSnippet]
    # 디버그 모드 결과 등을 담기 위해 유연하게 설정하거나, 별도 디버그 스키마를 쓸 수도 있음
    commit_diffs: Optional[str] = None 

    class Config:
        json_schema_extra = {
            "example": {
                "recommended_titles": ["FastAPI 정복기"],
                "markdown_skeleton": "# 제목...",
                "concepts": [{"keyword": "Celery", "description": "...", "difficulty": "Intermediate"}],
                "snippets": []
            }
        }