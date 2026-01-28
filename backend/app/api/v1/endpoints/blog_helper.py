from fastapi import APIRouter, Depends, HTTPException
from app.api.deps import get_current_user
from app.models.user import User
from app.core.security import decrypt_token
from app.schemas.blog_helper import BlogInfo, BlogPostRequest, BlogPostResponse, FinalPostRequest
from backend.app.services.blog_info_service import BlogDiscoveryService
from app.services.github_context_builder import GithubContextBuilder
from app.services.ai.blog_post_generator import AiBlogPostGenerator
from app.worker import task_post_to_blog # (아래에서 정의할 워커)

router = APIRouter()

# 1. 블로그 목록 및 카테고리 조회
@router.get("/blogs", response_model=list[BlogInfo])
def get_user_blogs(current_user: User = Depends(get_current_user)):
    token = decrypt_token(current_user.github_access_token)
    service = BlogDiscoveryService(token)
    return service.get_user_blogs()

# 2. AI 포스팅 생성 (초안 생성)
@router.post("/generate", response_model=BlogPostResponse)
async def generate_blog_draft(
    request: BlogPostRequest,
    current_user: User = Depends(get_current_user)
):
    token = decrypt_token(current_user.github_access_token)
    
    # 2-1. 데이터 수집 (기간 필터링 적용)
    builder = GithubContextBuilder(token, request.target_repo)
    # [중요] 마지막 활동 기준으로 기간 설정
    builder.set_period_relative_to_last_commit(request.period_days)
    
    context = await (
        builder
        .with_diffs() # 코드 변경사항 필수
        .with_prs()   # PR 내용 필수
        .with_tech_stack()
        .build()
    )
    
    if not context:
        raise HTTPException(status_code=400, detail="해당 기간 내 변경사항이 없습니다.")

    # 2-2. AI 생성
    ai_service = AiBlogPostGenerator()
    result = await ai_service.generate_post(context, request.template_type)
    
    # 2-3. Front Matter에 카테고리 주입 (AI 결과 수정)
    # 사용자가 선택한 카테고리를 마크다운 상단에 삽입
    category_line = f"categories: [{request.selected_category}]" 
    if request.template_type == 'docs':
        category_line = f"parent: {request.selected_category}"
        
    result['markdown_content'] = f"---\ntitle: {result['title_recommendations'][0]}\n{category_line}\n---\n\n" + result['markdown_content']
    
    return result

# 3. 최종 업로드 (사용자가 수정 후)
@router.post("/post")
def post_to_blog(
    request: FinalPostRequest,
    current_user: User = Depends(get_current_user)
):
    token = decrypt_token(current_user.github_access_token)
    
    # 비동기 워커로 실제 커밋 위임
    from app.worker import task_post_to_blog
    task_post_to_blog.delay(token, request.model_dump())
    
    return {"status": "posting", "message": "블로그에 업로드를 시작했습니다."}