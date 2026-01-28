import yaml
import re
from datetime import datetime
from app.schemas.blog import FinalPostRequest

class BlogPostBuilder:
    def __init__(self, request: FinalPostRequest):
        self.req = request
        self.now = datetime.now()
        # Jekyll 포맷 날짜 (YYYY-MM-DD HH:MM:SS +0900)
        self.date_str = self.now.strftime("%Y-%m-%d %H:%M:%S +0900")
        self.date_only = self.now.strftime("%Y-%m-%d")

    def build(self):
        """테마에 따라 경로와 최종 컨텐츠(FM+Body) 반환"""
        if self.req.theme_type == 'tech_blog': # Chirpy
            return self._build_chirpy()
        elif self.req.theme_type == 'docs':    # Docs
            return self._build_docs()
        else:
            # 기본값 (Chirpy)
            return self._build_chirpy()

    # =========================================================
    # 1. [Chirpy] 테마 빌더
    # 구조: _posts/Category/YYYY-MM-DD-Title.md
    # =========================================================
    def _build_chirpy(self):
        # 1. Front Matter 딕셔너리 생성
        fm = {
            'title': self.req.title,
            'date': self.date_str,
            'categories': [c.strip() for c in self.req.category.split('/') if c.strip()],
            'tags': self.req.tags,
        }

        # 선택적 필드 추가
        if self.req.author:
            fm['author'] = self.req.author
        if self.req.description:
            fm['description'] = self.req.description
            
        # 옵션 (true인 것만 추가하거나 전부 추가)
        if self.req.options.math: fm['math'] = True
        if self.req.options.mermaid: fm['mermaid'] = True
        if self.req.options.pin: fm['pin'] = True

        # 이미지 (path, lqip, alt)
        if self.req.image and self.req.image.path:
            img_data = {'path': self.req.image.path}
            if self.req.image.lqip:
                img_data['lqip'] = self.req.image.lqip
            if self.req.image.alt:
                img_data['alt'] = self.req.image.alt
            fm['image'] = img_data

        # 2. 파일 경로 생성
        # URL 안전하게 제목 변경 (공백 -> 하이픈)
        safe_title = self._slugify(self.req.title)
        safe_category = self.req.category.replace(" ", "_") # 폴더명엔 공백 지양
        
        # 파일명 포맷: YYYY-MM-DD-Title.md (Jekyll 표준)
        filename = f"{self.date_only}-{safe_title}.md"
        
        # 최종 경로: _posts/카테고리/파일명
        file_path = f"_posts/{safe_category}/{filename}"

        # 3. 컨텐츠 결합
        full_content = self._combine(fm, self.req.markdown_content)
        
        return file_path, full_content

    # =========================================================
    # 2. [Docs] 테마 빌더 (Just-the-Docs 등)
    # 구조: docs/Category/Title.md
    # =========================================================
    def _build_docs(self):
        # Docs 테마는 보통 layout, parent 구조를 사용
        fm = {
            'layout': 'default',
            'title': self.req.title,
            'nav_order': 1, # 로직에 따라 자동 할당 가능
        }
        
        # 카테고리를 Parent로 설정
        categories = [c.strip() for c in self.req.category.split('/') if c.strip()]
        if categories:
            fm['parent'] = categories[0]
            if len(categories) > 1:
                fm['grand_parent'] = categories[1]

        safe_title = self._slugify(self.req.title)
        safe_category = categories[0] if categories else "General"
        
        file_path = f"docs/{safe_category}/{safe_title}.md"
        full_content = self._combine(fm, self.req.markdown_content)

        return file_path, full_content

    # --- Utils ---
    def _slugify(self, text: str) -> str:
        # 간단하게 공백만 치환 (한글 지원을 위해 URL Encode 안함)
        return re.sub(r'\s+', '-', text.strip())

    def _combine(self, fm_dict: dict, content: str) -> str:
        # YAML 변환 (Unicode 유지, 흐름 스타일 방지)
        yaml_str = yaml.dump(
            fm_dict, 
            allow_unicode=True, 
            default_flow_style=None, 
            sort_keys=False
        )
        return f"---\n{yaml_str}---\n\n{content}"