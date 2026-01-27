import asyncio
from typing import Dict, Any, List
from app.services.github_client import GithubClient
from datetime import datetime, timedelta


class GithubContextBuilder:
    """
    [GithubContextBuilder]
    Builder Pattern을 사용하여 GithubClient가 제공하는 기능들을 '조립'하는 역할을 합니다.
    
    특징:
    1. Method Chaining: .with_tree().with_diffs() 형태로 필요한 데이터만 선택합니다.
    2. Dependency Management: 데이터 간 의존성(예: PR 분석을 위해선 커밋 정보가 필요함)을 고려하여 실행 순서를 최적화합니다.
    3. Resource Management: 빌드 완료 후 Client 리소스를 확실하게 정리합니다.
    """

    def __init__(self, token: str, repo_url: str):
        self.token = token
        self.repo_url = repo_url
        self.client = GithubClient(token)
        
        # 기본 설정
        self.branch = "main"
        self.period_days = 3
        
        # 데이터 선택 플래그 (무엇을 가져올지 결정)
        self._needs = {
            'tree': False,
            'diffs': False,
            'prs': False,
            'tech': False,
            'readme': False,
            'features': False, # [New] 기능 명세 추출 플래그
        }

    # =================================================================
    # 1. 설정 메서드 (Configuration)
    # =================================================================

    def set_branch(self, branch: str):
        self.branch = branch
        return self

    def set_period(self, days: int):
        self.period_days = days
        return self
    
    def set_period_relative_to_last_commit(self, days: int):
        """
        마지막 커밋 날짜를 기준으로 days일 전까지의 데이터만 가져오도록 설정
        """
        # 1. 메인 브랜치의 마지막 커밋 조회
        commits = self.repo.get_commits(sha=self.branch)
        if commits.totalCount > 0:
            last_commit_date = commits[0].commit.author.date
            since_date = last_commit_date - timedelta(days=days)
            
            self.since = since_date
            self.until = last_commit_date
        return self

    # =================================================================
    # 2. 선택 메서드 (Selectors)
    # =================================================================

    def with_tree(self):
        """파일 트리 구조 포함"""
        self._needs['tree'] = True
        return self

    def with_diffs(self):
        """코드 변경사항(Diff) 포함"""
        self._needs['diffs'] = True
        return self

    def with_prs(self):
        """PR 정보 포함"""
        self._needs['prs'] = True
        return self

    def with_tech_stack(self):
        """기술 스택 분석 포함"""
        self._needs['tech'] = True
        return self

    def with_readme(self):
        """README 파일 포함"""
        self._needs['readme'] = True
        return self
    
    # [New Selector]
    def with_features(self):
        """변경된 코드의 구조(함수/클래스 정의) 요약 포함"""
        self._needs['features'] = True
        return self

    # =================================================================
    # 3. 실행 및 조립 (Build & Assemble)
    # =================================================================

    async def build(self) -> Dict[str, Any]:
        try:
            # 1. URL 파싱
            owner, repo = self.client._parse_repo_url(self.repo_url)
            full_name = f"{owner}/{repo}"

            # 2. 날짜 범위 계산 (Diff나 PR이 필요할 때만 수행)
            start_dt, end_dt = await self.client.calculate_date_range(self.repo_url, self.branch, self.period_days)

            # =========================================================
            # [Phase 1] 독립적인 데이터 병렬 수집
            # 서로 의존성이 없는 무거운 작업들을 동시에 실행합니다.
            # =========================================================
            tasks = {}

            # A. 파일 목록 (트리나 기술스택 분석에 필요)
            if self._needs['tree'] or self._needs['tech']:
                tasks['all_paths'] = self.client.fetch_all_file_paths(full_name, self.branch)

            # B. 코드 변경사항 & 커밋 (Diff나 PR, 트리 마킹에 필요)
            # PR 분석이 필요하면 Diff(커밋정보)가 반드시 선행되어야 함
            if self._needs['diffs'] or self._needs['prs']:
                tasks['diff_data'] = self.client.analyze_code_changes(full_name, self.branch, start_dt, end_dt)

            # C. Readme (독립적임)
            if self._needs['readme']:
                tasks['readme'] = self.client.analyze_readme(full_name, self.branch)

            # [Dependency Logic Update]
            # Features를 뽑으려면 '무엇이 변경되었는지(Diff)' 알아야 함.
            # 따라서 Features 요청 시 Diff 분석을 강제로 수행하거나, 최소한 커밋 분석은 해야 함.
            if self._needs['features'] and 'diff_data' not in tasks:
                tasks['diff_data'] = self.client.analyze_code_changes(full_name, self.branch, start_dt, end_dt)

            # Phase 1 실행 (아무것도 요청 안했으면 빈 딕셔너리 리턴)
            if not tasks:
                return {}
            
            # 병렬 실행 후 결과 매핑
            results = await asyncio.gather(*tasks.values())
            phase1_data = dict(zip(tasks.keys(), results))

            # =========================================================
            # [Phase 2] 의존성 데이터 처리 및 최종 조립
            # Phase 1의 결과를 바탕으로 2차 가공을 수행합니다.
            # =========================================================
            final_context = {}
            
            # 1차 데이터 추출
            all_paths = phase1_data.get('all_paths', [])
            diff_data = phase1_data.get('diff_data', {})
            
            commits = diff_data.get('commits', [])
            changed_files = diff_data.get('changed_files', set())

            # ✅ [Check 4] 여기가 가장 중요! 결과를 final_context에 넣는 로직
            if self._needs['features']:
                final_context['feature_summary'] = await self.client.extract_features_from_files(
                    full_name, self.branch, changed_files
                )

            # --- D. Tech Stack 분석 (파일 목록이 있어야 최적화 가능) ---
            if self._needs['tech']:
                # all_paths를 넘겨줘서 API 호출을 아낌 (GithubClient 내부 로직 활용)
                final_context['tech_stack'] = await self.client.analyze_tech_stack(full_name, self.branch, all_paths)

            # --- E. PR 분석 (커밋 목록이 있어야 가능) ---
            if self._needs['prs']:
                final_context['pr_background'] = await self.client.analyze_prs(full_name, commits)

            # --- F. Tree 생성 (파일 목록 + 변경된 파일 정보 조합) ---
            if self._needs['tree']:
                # Diff 분석을 안 했으면 changed_files는 비어있음 -> 별표 마킹 없는 순수 트리 생성
                final_context['project_structure'] = self.client.build_project_tree(all_paths, changed_files)

            # --- G. 나머지 단순 매핑 ---
            if self._needs['diffs']:
                final_context['detailed_changes'] = diff_data.get('detailed_changes', "")
                # 변경된 파일 목록 요약도 제공
                final_context['change_summary'] = list(changed_files)

            if self._needs['readme']:
                final_context['readme_summary'] = phase1_data.get('readme', "")

            return final_context

        finally:
            # 빌더 사용이 끝나면 반드시 Client 리소스를 해제
            await self.client.close()