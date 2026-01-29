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
        # [수정] 테마명 통일 (tech_blog == chirpy)
        theme = self.req.theme_type
        if theme == 'chirpy' or theme == 'tech_blog':
            return self._build_chirpy()
        elif theme == 'docs':
            return self._build_docs()
        else:
            return self._build_chirpy()

    # =========================================================
    # 1. [Chirpy] 테마 빌더
    # 구조: _posts/Category/YYYY-MM-DD-Title.md
    # =========================================================
    def _build_chirpy(self):
        fm = {
            'title': self.req.title,
            'date': self.date_str,
            # Chirpy는 [Main, Sub] 형태의 리스트 지원
            'categories': [c.strip() for c in self.req.category.split('/') if c.strip()],
            'tags': self.req.tags,
        }

        if self.req.author:
            fm['author'] = self.req.author
        if self.req.description:
            fm['description'] = self.req.description
            
        if self.req.options.math: fm['math'] = True
        if self.req.options.mermaid: fm['mermaid'] = True
        if self.req.options.pin: fm['pin'] = True

        if self.req.image and self.req.image.path:
            img_data = {'path': self.req.image.path}
            if self.req.image.lqip: img_data['lqip'] = self.req.image.lqip
            if self.req.image.alt: img_data['alt'] = self.req.image.alt
            fm['image'] = img_data

        safe_title = self._slugify(self.req.title)
        
        # 카테고리가 없으면 Uncategorized
        safe_category = self.req.category.replace(" ", "_") if self.req.category else "Uncategorized"
        
        filename = f"{self.date_only}-{safe_title}.md"
        file_path = f"_posts/{safe_category}/{filename}"

        full_content = self._combine(fm, self.req.markdown_content)
        return file_path, full_content

    # =========================================================
    # 2. [Docs] 테마 빌더 (Just-the-Docs)
    # 구조: docs/Category/Title.md
    # =========================================================
    def _build_docs(self):
        fm = {
            'layout': 'default',
            'title': self.req.title,
        }
        
        # [수정] Nav Order 처리
        if self.req.options.nav_order:
            try:
                # 숫자면 int로, 아니면 str로 저장
                fm['nav_order'] = int(self.req.options.nav_order)
            except:
                fm['nav_order'] = self.req.options.nav_order

        # [수정] Parent 처리 (Category를 Parent로 사용)
        parent = self.req.category.strip()
        
        if parent and parent != "Home":
            fm['parent'] = parent
            # 파일 경로: docs/Parent/Title.md
            safe_parent = self._slugify(parent)
            safe_title = self._slugify(self.req.title)
            file_path = f"docs/{safe_parent}/{safe_title}.md"
        else:
            # Home(Root)이거나 Parent가 없는 경우 -> docs/Title.md (최상위 문서)
            safe_title = self._slugify(self.req.title)
            file_path = f"docs/{safe_title}.md"

        full_content = self._combine(fm, self.req.markdown_content)
        return file_path, full_content

    # --- Utils ---
    def _slugify(self, text: str) -> str:
        # 공백 -> 하이픈, 특수문자 제거 (한글은 유지하되 공백만 처리)
        # 파일명 안전하게 만들기
        text = text.strip()
        text = re.sub(r'\s+', '-', text)
        # 슬래시나 역슬래시는 파일 경로 오인 방지를 위해 제거
        text = re.sub(r'[\\/]', '', text)
        return text

    def _combine(self, fm_dict: dict, content: str) -> str:
        yaml_str = yaml.dump(
            fm_dict, 
            allow_unicode=True, 
            default_flow_style=None, 
            sort_keys=False
        )
        return f"---\n{yaml_str}---\n\n{content}"