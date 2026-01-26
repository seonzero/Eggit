# app/utils/tree_builder.py
import os
from typing import List, Set, Dict

# 1. 무시할 디렉토리 강화 (정적 리소스, 빌드 결과물 등)
DEFAULT_IGNORE_DIRS = {
    '.git', '.github', '.idea', '.vscode', '__pycache__', 'node_modules',
    'dist', 'build', 'coverage', 'venv', 'env', '.DS_Store',
    'yarn.lock', 'package-lock.json', 'poetry.lock',
    'assets', 'images', 'fonts', 'public', 'docs', 'tests/__snapshots__'
}

# 2. 무시할 파일 확장자 추가 (로직과 무관한 바이너리/미디어 파일)
IGNORE_EXTENSIONS = {
    '.png', '.jpg', '.jpeg', '.gif', '.ico', '.svg', '.webp',
    '.mp4', '.mp3', '.wav', '.mov',
    '.pdf', '.zip', '.tar', '.gz', '.7z', '.rar',
    '.exe', '.dll', '.so', '.dylib', '.bin',
    '.ttf', '.otf', '.woff', '.woff2', '.eot',
    '.csv', '.xlsx', '.xls', '.db', '.sqlite',
    '.pyc', '.mo'
}

class TreeBuilder:
    @staticmethod
    def is_ignored(path: str, ignore_dirs: Set[str]) -> bool:
        """파일 경로가 무시해야 할 디렉토리나 확장자에 포함되는지 확인"""
        parts = path.split('/')
        
        # 디렉토리 필터링
        if any(part in ignore_dirs for part in parts):
            return True
            
        # 확장자 필터링
        _, ext = os.path.splitext(path)
        if ext.lower() in IGNORE_EXTENSIONS:
            return True
            
        return False

    @staticmethod
    def build_change_focused_tree(
        file_paths: List[str],
        changed_files: Set[str],
        max_depth: int = 3,
        ignore_set: Set[str] = DEFAULT_IGNORE_DIRS,
        max_files_per_dir: int = 10  # 디렉토리 당 최대 표시 파일 수 제한
    ) -> str:
        """
        변경된 파일 위주로 트리를 생성하되, 불필요한 에셋은 제거하고
        파일이 너무 많은 디렉토리는 요약합니다.
        """
        relevant_prefixes = set()

        # 변경된 파일의 상위 경로들을 수집하여 트리의 뼈대 구성
        for path in changed_files:
            parts = path.split("/")[:max_depth]
            for i in range(1, len(parts) + 1):
                relevant_prefixes.add("/".join(parts[:i]))

        # 1차 필터링: 관련 경로이면서 무시 목록에 없는 파일만 선정
        filtered_paths = []
        for p in file_paths:
            # 변경된 파일과 관련있는 경로인지 확인 (Context 확보)
            is_relevant = any(p.startswith(prefix) for prefix in relevant_prefixes)
            # AI에게 불필요한 파일인지 확인 (Token 절약)
            should_ignore = TreeBuilder.is_ignored(p, ignore_set)
            
            # 단, 변경된 파일이라면 무시 규칙을 뚫고 무조건 포함 (가장 중요)
            if p in changed_files:
                filtered_paths.append(p)
            elif is_relevant and not should_ignore:
                filtered_paths.append(p)

        # 트리 구조 생성
        tree = {}
        for path in filtered_paths:
            parts = path.split("/")
            current = tree
            for part in parts:
                current = current.setdefault(part, {})

        return TreeBuilder._generate_ascii_tree_with_marks(
            tree,
            changed_files,
            max_files_per_dir=max_files_per_dir
        )

    @staticmethod
    def _generate_ascii_tree_with_marks(
        tree: dict,
        changed_files: Set[str],
        prefix: str = "",
        current_path: str = "",
        max_files_per_dir: int = 10
    ) -> str:
        lines = []
        keys = sorted(tree.keys())
        total_items = len(keys)
        
        # 3. 디렉토리 내 파일이 너무 많으면 요약 (Token 최적화)
        # 단, 변경된 파일이 포함되어 있다면 그 파일은 생략하지 않도록 주의해야 함
        # 여기서는 단순화를 위해 리스트 상단 N개만 보여주되, 
        # 실제 구현에서는 "변경된 파일"을 우선순위로 정렬하여 보여주는 것이 좋음.
        
        # 변경된 파일이 있는 항목을 우선적으로 상단에 배치하기 위한 정렬
        def sort_key(k):
            full_path = f"{current_path}/{k}" if current_path else k
            # 1순위: 변경된 파일, 2순위: 디렉토리(하위 트리 있음), 3순위: 알파벳
            is_changed = full_path in changed_files
            has_children = bool(tree[k])
            return (not is_changed, not has_children, k)

        sorted_keys = sorted(keys, key=sort_key)
        
        # 출력할 아이템 선정 (제한 개수 적용)
        display_keys = sorted_keys
        hidden_count = 0
        
        if total_items > max_files_per_dir:
            # 변경된 파일은 무조건 포함하고, 나머지는 잘라냄
            priority_keys = [k for k in sorted_keys if (f"{current_path}/{k}" if current_path else k) in changed_files]
            remaining_slots = max_files_per_dir - len(priority_keys)
            
            other_keys = [k for k in sorted_keys if k not in priority_keys]
            
            if remaining_slots > 0:
                display_keys = priority_keys + other_keys[:remaining_slots]
                hidden_count = len(other_keys) - remaining_slots
            else:
                display_keys = priority_keys
                hidden_count = len(other_keys)
            
            # 다시 이름순 등으로 정렬하고 싶다면 여기서 display_keys.sort() 가능
            display_keys.sort() 

        for idx, key in enumerate(display_keys):
            # 마지막 요소인지 확인 (생략된 파일이 있다면 마지막이 아님)
            is_last_visual = (idx == len(display_keys) - 1) and (hidden_count == 0)
            connector = "└── " if is_last_visual else "├── "

            path = f"{current_path}/{key}" if current_path else key
            is_changed = path in changed_files

            marker = " ⭐" if is_changed else ""
            lines.append(f"{prefix}{connector}{key}{marker}")

            if tree[key]:
                extension = "    " if is_last_visual else "│   "
                lines.append(
                    TreeBuilder._generate_ascii_tree_with_marks(
                        tree[key],
                        changed_files,
                        prefix + extension,
                        path,
                        max_files_per_dir
                    )
                )

        # 생략된 파일 개수 표시
        if hidden_count > 0:
            lines.append(f"{prefix}└── ... ({hidden_count} more items)")

        return "\n".join(lines)