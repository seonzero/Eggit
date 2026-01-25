from pydantic import BaseModel, Field, EmailStr, field_validator
from typing import Optional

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
# [공통] 테마 설정 모델
# =================================================================
class ThemeSettings(BaseModel):
    """
    사용자 커스텀 색상 설정
    Just the Docs는 아래 3가지 변수를 SCSS로 변환하여 적용합니다.
    """
    
    # 폰트 (선택)
    font_import_url: Optional[str] = Field(None)
    font_family_base: Optional[str] = Field(None)

    # [Just the Docs 핵심 3요소]
    sidebar_bg: str = Field("#f5f6fa", description="사이드바 배경색 ($nav-background-color)")
    main_bg: str = Field("#ffffff", description="메인 컨텐츠 배경색 ($body-background-color)")
    sidebar_active_color: str = Field("#7253ed", description="포인트 컬러 ($link-color, $btn-primary-bg)")

    # (Docs에서는 사용 안 함, Chirpy 호환용)
    card_bg: Optional[str] = Field(None)
    text_color: Optional[str] = Field(None)
    heading_color: Optional[str] = Field(None)
    link_color: Optional[str] = Field(None)

# =================================================================
# 3. 메인 기술 블로그 생성 요청 (Chirpy)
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

    # 커스텀 테마 설정
    theme_settings: Optional[ThemeSettings] = Field(
        default_factory=ThemeSettings, 
        description="사용자 정의 테마 설정"
    )

    github_username: str = Field(..., description="GitHub 사용자명")


# =================================================================
# 2. 문서 사이트 생성 요청 (Docs)
# =================================================================
class BlogCreateDocs(BaseModel):
    """
    Just the Docs 테마 블로그 생성 요청 DTO
    """

    # [필수] 타겟 레포지토리
    target_repo: str = Field(..., pattern=r"^[\w-]+/[\w.-]+$")

    # [필수] 프로젝트 이름 (사이트 제목)
    project_name: str = Field(..., min_length=2, max_length=50)

    # [선택] 설명
    description: Optional[str] = Field(None)

    # [New] 테마 설정 (프론트엔드의 customTheme 객체 매핑)
    theme_settings: Optional[ThemeSettings] = Field(
        default_factory=ThemeSettings,
        description="색상 커스터마이징 설정"
    )

    @field_validator('target_repo')
    def validate_repo_format(cls, v):
        if '/' not in v:
            raise ValueError('레포지토리 형식은 "username/repo-name" 이어야 합니다.')
        return v