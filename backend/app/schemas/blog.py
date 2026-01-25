from pydantic import BaseModel, Field, EmailStr, field_validator
from datetime import datetime
from typing import Optional, List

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

    # 커스텀 테마 설정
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


# =================================================================
# 4. AI 블로그 포스팅 생성 기능 (Template 1)
# =================================================================

# --- 4-1. 포스팅 생성 요청 (Input) ---
class BlogPostGenerationRequest(BaseModel):
    """
    AI 기술 블로그 포스팅 뼈대 생성 요청
    특정 기간의 커밋 내역을 분석하여 글감을 추출합니다.
    """
    
    # 분석 대상
    target_repo: str = Field(..., pattern=r"^[\w-]+/[\w.-]+$", description="분석할 레포지토리 (예: username/repo)")
    branch: str = Field("main", description="분석할 브랜치 명")
    
    # 필터링 (입력량 조절)
    start_date: datetime = Field(..., description="분석 시작 날짜 (ISO 8601)")
    end_date: datetime = Field(..., description="분석 종료 날짜 (ISO 8601)")
    
    # 사용자 의도 (프롬프트)
    user_intent: Optional[str] = Field(
        None, 
        description="글 작성 방향성 (예: '트러블슈팅 위주로 써줘', '초보자 대상 튜토리얼')"
    )

    @field_validator('target_repo')
    def validate_repo_format(cls, v):
        if '/' not in v:
            raise ValueError('레포지토리 형식은 "username/repo-name" 이어야 합니다.')
        return v

# --- 4-2. 포스팅 생성 응답 구성요소 (Components) ---

class CodeSnippet(BaseModel):
    """AI가 추출한 핵심 코드 조각 (블로그 본문 삽입용)"""
    file_path: str = Field(..., description="파일 경로")
    code: str = Field(..., description="코드 내용 (Diff 또는 핵심 로직)")
    explanation: str = Field(..., description="이 코드가 왜 중요한지에 대한 한 줄 설명")
    language: str = Field("python", description="Syntax Highlighting용 언어 정보")

class ConceptCard(BaseModel):
    """커밋 내역 기반 기술/이론 설명 카드"""
    keyword: str = Field(..., description="핵심 키워드 (예: Celery, Virtual DOM)")
    description: str = Field(..., description="해당 개념에 대한 요약 설명")
    difficulty: str = Field("Intermediate", description="난이도 (Basic, Intermediate, Advanced)")

# --- 4-3. 포스팅 생성 최종 응답 (Output) ---

# [수정] 클래스 명칭을 BlogSkeletonResponse 로 통일
class BlogSkeletonResponse(BaseModel):
    """
    AI 분석 결과 (에디터 렌더링용 데이터)
    완성된 글이 아닌, '뼈대'와 '재료'를 반환합니다.
    """
    
    # 1. 주제 추천
    recommended_titles: List[str] = Field(..., description="AI가 추천하는 블로그 제목 후보 (3~5개)")
    
    # 2. 마크다운 뼈대 (Editor Main Content)
    markdown_skeleton: str = Field(
        ..., 
        description="헤더와 소제목, 가이드 주석이 포함된 마크다운 템플릿 문자열"
    )
    
    # 3. 참고 자료 (Sidebar Content)
    concepts: List[ConceptCard] = Field(..., description="이론 및 개념 설명 카드 리스트")
    snippets: List[CodeSnippet] = Field(..., description="인용 가능한 코드 스니펫 리스트")
    
    commit_diffs: Optional[str] = Field(
        None,
        description="분석 기간 내 Git diff raw text"
    )
    class Config:
        json_schema_extra = {
            "example": {
                "recommended_titles": ["FastAPI 비동기 처리 정복기", "Celery 도입 시행착오"],
                "markdown_skeleton": "# (제목을 선택하세요)\n\n## 1. 도입 배경\n\n\n## 2. 해결 방법...",
                "concepts": [{"keyword": "Celery", "description": "비동기 작업 큐...", "difficulty": "Intermediate"}],
                "snippets": [{"file_path": "worker.py", "code": "app.task...", "explanation": "비동기 태스크 정의", "language": "python"}]
            }
        }