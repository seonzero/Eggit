import re
from io import StringIO
from typing import List, Dict, Optional
# pip install unidiff
from unidiff import PatchSet, PatchedFile

class UniversalDietDiffRefiner:
    """
    [UniversalDietDiffRefiner]
    다양한 언어/프레임워크 환경에서 '기술 블로그 포스팅'에 불필요한 노이즈를 제거하고
    핵심 로직만 추출하는 범용 Diff 정제기입니다.
    """
    def __init__(self, max_hunk_lines=30):
        self.max_hunk_lines = max_hunk_lines

        # =========================================================
        # [Tier 3] 완전 무시 패턴 (파일명/경로 기준) - AI에게 절대 노출 금지
        # =========================================================
        self.IGNORE_PATTERNS = [
            # 1. 패키지 매니저 Lock 파일 (모든 언어)
            r"package-lock\.json$", r"yarn\.lock$", r"pnpm-lock\.yaml$", 
            r"Pipfile\.lock$", r"poetry\.lock$", r"Gemfile\.lock$", 
            r"go\.sum$", r"Cargo\.lock$", r"composer\.lock$",

            # 2. 정적 자산 및 바이너리 (Assets)
            r"\.(png|jpg|jpeg|gif|svg|ico|webp|bmp|tiff)$",  # 이미지
            r"\.(woff|woff2|ttf|eot|otf)$",                  # 폰트
            r"\.(mp4|mov|avi|mp3|wav)$",                     # 미디어
            r"\.(zip|tar|gz|7z|rar|jar|war|ear|pdf|exe|dll|so|dylib)$", # 압축/바이너리

            # 3. 빌드 아티팩트 및 캐시
            r"(__pycache__|node_modules|\.git|\.idea|\.vscode|\.venv|venv|env|build|dist|target|out|bin|obj)/",
            r"\.min\.(js|css)$",  # Minified files
            r"\.map$",            # Source maps
            r"\.pyc$", r"\.pyo$", # Python bytecode

            # 4. 기타 노이즈
            r"LICENSE$", r"\.DS_Store$", r"Thumbs\.db$", r"\.log$"
        ]

        # =========================================================
        # [Tier 2] 요약 대상 패턴 - "변경되었다"는 사실만 알림
        # =========================================================
        self.SUMMARIZE_PATTERNS = [
            # 1. 데이터베이스/마이그레이션
            r"migrations/.*\.py$",  # Django/Flask
            r"db/migrate/.*\.rb$",  # Rails
            r"sql/.*\.sql$",        # Raw SQL Dumps

            # 2. 설정 파일 및 의존성 명세 (버전만 바뀌는 경우가 많음)
            r"package\.json$", r"requirements\.txt$", r"pyproject\.toml$",
            r"go\.mod$", r"pom\.xml$", r"build\.gradle.*$", r"Dockerfile", 
            r"docker-compose.*\.yml$", r"\.env.*", r"\.gitignore$",

            # 3. 프론트엔드 스타일/마크업 (로직 아님)
            r"\.(css|scss|sass|less|styl)$", # 스타일 시트
            r"\.(html|jsp|asp|php)$",        # 단순 템플릿 (로직 섞일 수 있으나 보통 노이즈)
            
            # 4. 테스트 코드/데이터 (블로그 글감으로는 보통 부차적)
            r"(test|spec|mock|fixture)s?/.*", # test 디렉토리
            r"_test\.go$", r"\.test\.(js|ts)$", r"\.spec\.(js|ts)$", r"tests\.py$",
            r"fixtures/.*\.json$"
        ]

        # =========================================================
        # [Line Filter] 코드 내부의 노이즈 라인 제거 (다국어 지원)
        # =========================================================
        self.NOISE_LINE_PATTERNS = [
            # Import/Package 구문 (언어별)
            r"^\s*(import|from|package|include|using|require)\s+", 
            r"^\s*#include", 

            # 로그 출력 (언어별)
            r"^\s*(console\.log|print|System\.out\.print|fmt\.Print|logger\.|logging\.|log\.)",

            # 주석 (단일 라인 주석만 타겟팅 - 함수 설명 독스트링은 남김)
            r"^\s*(//|#)(?!\s*(TODO|FIXME))", 

            # 구조적 노이즈 (빈 줄, 닫는 괄호만 있는 줄, 세미콜론만 있는 줄)
            r"^\s*[\{\}\[\]\(\);,]+\s*$",
            r"^\s*$"
        ]

    def refine(self, raw_diff: str) -> str:
        """
        [Main Method] Raw Git Diff 문자열을 받아 정제된 요약 리포트를 반환합니다.
        """
        if not raw_diff: return ""
        
        try:
            patch_set = PatchSet(StringIO(raw_diff))
        except Exception:
            # 파싱 실패 시 원본의 앞부분만 약간 반환 (Fallback)
            return f"Error parsing diff. Raw content excerpt:\n{raw_diff[:500]}"

        buffer = []
        summary_buffer = {"configs": [], "ui": [], "db": [], "tests": []}

        for patched_file in patch_set:
            path = patched_file.path
            
            # 1. [Tier 3] 완전 무시 (Ignore)
            if self._matches(path, self.IGNORE_PATTERNS):
                continue

            # 2. [Tier 2] 요약 분류 (Summarize)
            if self._matches(path, self.SUMMARIZE_PATTERNS):
                category = self._categorize_summary(path)
                filename = path.split('/')[-1]
                if filename not in summary_buffer[category]:
                    summary_buffer[category].append(filename)
                continue

            # 3. [Tier 1] 핵심 코드 정제 (Refine)
            refined_content = self._refine_code_file(patched_file)
            if refined_content:
                buffer.append(f"## File: {path}\n{refined_content}")

        # --- 최종 리포트 조합 ---
        report = []
        
        # A. 요약 섹션 생성
        has_summary = any(summary_buffer.values())
        if has_summary:
            report.append("### 🔍 Changes Summary (Details Omitted)")
            if summary_buffer["configs"]:
                report.append(f"- **Config/Deps**: {', '.join(summary_buffer['configs'])}")
            if summary_buffer["db"]:
                report.append(f"- **Database**: {', '.join(summary_buffer['db'])}")
            if summary_buffer["ui"]:
                report.append(f"- **UI/Style**: {len(summary_buffer['ui'])} files changed")
            if summary_buffer["tests"]:
                report.append(f"- **Tests**: {len(summary_buffer['tests'])} files updated")
            report.append("\n---")

        # B. 본문 섹션
        if buffer:
            report.append("\n\n".join(buffer))
        else:
            # 변경사항은 있지만 모두 필터링된 경우
            if has_summary:
                report.append("(All changes were in configuration, UI, or DB files.)")
            else:
                report.append("(No significant logic changes found in this diff)")

        return "\n".join(report)

    def _refine_code_file(self, patched_file: PatchedFile) -> str:
        """
        개별 코드 파일의 Patch에서 '추가된 핵심 라인'만 추출합니다.
        """
        file_diffs = []
        
        for hunk in patched_file:
            # 컨텍스트 헤더 정제 (불필요한 인자 정보 제거)
            # 예: "def my_func(arg1: int, arg2: str) -> None" => "def my_func(...)"
            context = hunk.section_header.strip() if hunk.section_header else "Global"
            context = re.sub(r'\(.*\).*', '(...)', context)

            # 추가된 라인만 필터링 (삭제된 라인은 블로그 글감으로 보통 불필요)
            added_lines = [
                line.value.rstrip() for line in hunk 
                if line.is_added and not self._is_noise_line(line.value)
            ]
            
            # 필터링 후 유의미한 변경이 없으면 이 덩어리(hunk)는 버림
            if not added_lines:
                continue
                
            # 내용 조립
            hunk_content = "\n".join([f"+ {l}" for l in added_lines])
            
            # 너무 길면 자르기 (토큰 절약)
            if len(added_lines) > self.max_hunk_lines:
                preview = added_lines[:self.max_hunk_lines]
                hunk_content = "\n".join([f"+ {l}" for l in preview])
                hunk_content += f"\n... (+ {len(added_lines) - self.max_hunk_lines} more lines) ..."

            file_diffs.append(f"@@ {context} @@\n{hunk_content}")

        return "\n\n".join(file_diffs)

    def _matches(self, path: str, patterns: List[str]) -> bool:
        """파일명이 패턴 목록 중 하나라도 일치하는지 확인"""
        return any(re.search(p, path, re.IGNORECASE) for p in patterns)

    def _is_noise_line(self, line: str) -> bool:
        """코드 라인이 노이즈 패턴에 일치하는지 확인"""
        return any(re.search(p, line) for p in self.NOISE_LINE_PATTERNS)

    def _categorize_summary(self, path: str) -> str:
        """요약 대상 파일의 카테고리를 경로 기반으로 분류"""
        path_lower = path.lower()
        if any(x in path_lower for x in ['migration', 'sql', 'db', 'schema']): return 'db'
        if any(x in path_lower for x in ['test', 'spec', 'fixture', '__tests__']): return 'tests'
        if any(re.search(p, path_lower) for p in [r"\.css$", r"\.scss$", r"\.html$", r"\.vue$", r"\.jsx$", r"\.tsx$"]): return 'ui'
        return 'configs'