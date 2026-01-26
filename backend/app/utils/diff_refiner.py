import re
from io import StringIO
from unidiff import PatchSet

class DiffRefiner:
    def __init__(self, max_hunk_lines=30):
        self.max_hunk_lines = max_hunk_lines
        
        # [Filter 1] 제거할 라인 패턴 (Import, 로그, 단순 괄호 등)
        self.IGNORE_PATTERNS = [
            r"^\s*import\s+", r"^\s*from\s+.*\s+import\s+",  # Python Import
            r"^\s*console\.log\(", r"^\s*print\(",           # Logs
            r"^\s*[\}\]\)]+;?$",                             # 닫는 괄호만 있는 줄
            r"^\s*$"                                         # 빈 줄
        ]

        # [Filter 2] CSS/Style 관련 변경 감지 (Vue/CSS 파일용)
        self.STYLE_PATTERNS = [
            r"^\s*\.", r"^\s*\#", r"^\s*[a-z-]+:", r"^\s*rgb", r"^\s*var\(--"
        ]

    def refine_patch(self, raw_diff: str) -> str:
        if not raw_diff: return ""
        try:
            patch_set = PatchSet(StringIO(raw_diff))
        except:
            return raw_diff[:500]

        refined_output = []

        for patched_file in patch_set:
            path = patched_file.path
            ext = path.split('.')[-1] if '.' in path else ''
            
            # 파일 헤더 (Markdown Style)
            file_buffer = [f"## File: {path}"]
            
            for hunk in patched_file:
                # 함수/클래스 컨텍스트 추출
                context = hunk.section_header.strip() if hunk.section_header else "Global"
                # 불필요한 인자 정보 등 제거하고 함수명만 남기기 (토큰 절약)
                context = re.sub(r'\(.*\).*', '(...)', context) 
                
                added = [l.value.strip() for l in hunk if l.is_added]
                removed = [l.value.strip() for l in hunk if l.is_removed]

                # 1. 노이즈 필터링
                if self._is_noise(added, removed): continue

                # 2. CSS 스타일 변경 요약 (Vue, CSS 파일인 경우)
                if ext in ['vue', 'css', 'scss'] and self._is_style_change(added):
                    file_buffer.append(f"@@ {context} @@\n(Style/CSS Updated: Colors, Layouts, etc.)")
                    continue

                # 3. 변경 내용 포맷팅
                diff_text = ""
                
                # 삭제된 코드는 갯수가 적을 때만 보여줌 (문맥 파악용)
                if 0 < len(removed) < 4: 
                    for line in removed:
                        diff_text += f"- {line}\n"
                elif len(removed) >= 4:
                    diff_text += f"[- {len(removed)} lines removed]\n"

                # 추가된 코드
                if added:
                    # 너무 긴 코드는 Truncate
                    count = 0
                    for line in added:
                        if self._is_ignorable_line(line): continue # 라인별 2차 필터링
                        
                        diff_text += f"+ {line}\n"
                        count += 1
                        if count >= self.max_hunk_lines:
                            diff_text += f"... (+ {len(added) - count} more lines) ...\n"
                            break
                
                if diff_text:
                    file_buffer.append(f"@@ {context} @@\n{diff_text.rstrip()}")

            # 변경사항이 있는 파일만 결과에 추가
            if len(file_buffer) > 1:
                refined_output.append("\n".join(file_buffer))

        return "\n\n".join(refined_output)

    def _is_noise(self, added, removed):
        """Diff 덩어리 자체가 노이즈인지 판별"""
        if not added and not removed: return True
        # 내용 없이 공백/주석만 변경된 경우 체크 로직 추가 가능
        return False

    def _is_ignorable_line(self, line):
        """개별 라인이 무시 가능한지 판별"""
        for pat in self.IGNORE_PATTERNS:
            if re.search(pat, line): return True
        return False

    def _is_style_change(self, added_lines):
        """추가된 라인들이 대부분 CSS 스타일인지 확인"""
        if not added_lines: return False
        style_lines = 0
        for line in added_lines:
            if any(re.search(p, line) for p in self.STYLE_PATTERNS):
                style_lines += 1
        
        # 80% 이상이 스타일 코드면 스타일 변경으로 간주
        return (style_lines / len(added_lines)) > 0.8