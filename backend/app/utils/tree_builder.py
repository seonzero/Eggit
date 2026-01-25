# app/utils/tree_builder.py
import os
from typing import List, Set

# 토큰 절약을 위해 제외할 불필요한 디렉토리/파일
DEFAULT_IGNORE = {
    '.git', '.github', '.idea', '.vscode', '__pycache__', 'node_modules',
    'dist', 'build', 'coverage', 'venv', 'env', '.DS_Store',
    'yarn.lock', 'package-lock.json', 'poetry.lock'
}
# app/utils/tree_builder.py

class TreeBuilder:
    @staticmethod
    def build_change_focused_tree(
        file_paths: List[str],
        changed_files: Set[str],
        max_depth: int = 3,
        ignore_set: Set[str] = DEFAULT_IGNORE
    ) -> str:
        """
        변경된 파일이 포함된 경로만 축약하여 ASCII 트리 생성
        """
        relevant_prefixes = set()

        for path in changed_files:
            parts = path.split("/")[:max_depth]
            for i in range(1, len(parts) + 1):
                relevant_prefixes.add("/".join(parts[:i]))

        filtered_paths = [
            p for p in file_paths
            if any(p.startswith(prefix) for prefix in relevant_prefixes)
        ]

        tree = {}
        for path in filtered_paths:
            parts = path.split("/")
            if parts[0] in ignore_set:
                continue
            current = tree
            for part in parts:
                current = current.setdefault(part, {})

        return TreeBuilder._generate_ascii_tree_with_marks(
            tree,
            changed_files
        )

    @staticmethod
    def _generate_ascii_tree_with_marks(
        tree: dict,
        changed_files: Set[str],
        prefix: str = "",
        current_path: str = ""
    ) -> str:
        lines = []
        keys = sorted(tree.keys())
        total = len(keys)

        for idx, key in enumerate(keys):
            is_last = idx == total - 1
            connector = "└── " if is_last else "├── "

            path = f"{current_path}/{key}" if current_path else key
            is_changed = path in changed_files

            marker = " ⭐" if is_changed else ""
            lines.append(f"{prefix}{connector}{key}{marker}")

            if tree[key]:
                extension = "    " if is_last else "│   "
                lines.append(
                    TreeBuilder._generate_ascii_tree_with_marks(
                        tree[key],
                        changed_files,
                        prefix + extension,
                        path
                    )
                )

        return "\n".join(lines)
