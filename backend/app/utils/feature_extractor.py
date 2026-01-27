import textwrap
from tree_sitter_languages import get_parser

class FeatureExtractor:
    """
    Tree-sitter를 사용하여 코드의 핵심 구조(클래스/함수 시그니처 + 독스트링)만 추출
    """
    def __init__(self):
        self.parsers = {
            "py": get_parser("python"),
            "js": get_parser("javascript"),
            "ts": get_parser("typescript"),
            "java": get_parser("java"),
            "go": get_parser("go"),
        }

    def extract_skeleton(self, filename: str, source_code: str) -> str:
        ext = filename.split('.')[-1]
        parser = self.parsers.get(ext)
        if not parser or not source_code:
            return ""

        try:
            tree = parser.parse(bytes(source_code, "utf8"))
            # 범용적인 함수/클래스 정의 쿼리 (언어별로 정교화 가능)
            # 여기서는 Python/JS 등 주요 언어에서 공통적으로 쓰이는 노드 타입명 위주로 매칭 시도
            query_scm = """
                (class_definition) @class
                (function_definition) @func
                (method_definition) @method
            """
            # 언어별 지원 여부에 따라 쿼리 실행이 다를 수 있음 (간소화)
            if ext == 'py':
                query = parser.language.query(query_scm)
                captures = query.captures(tree.root_node)
                skeletons = [self._make_skeleton(n.text.decode('utf8')) for n, _ in captures]
                if skeletons:
                    return f"## File: {filename} (Structure)\n" + "\n\n".join(skeletons)
        except Exception:
            pass
            
        return ""

    def _make_skeleton(self, code_text: str) -> str:
        lines = code_text.splitlines()
        if len(lines) <= 2: return code_text
        return f"{lines[0]}\n    # ... (Implementation Hidden) ..."