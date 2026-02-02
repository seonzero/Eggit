import os
import asyncio
import json
import logging
from typing import List, Dict, Any, Optional

# LangChain imports
from langchain_openai import ChatOpenAI
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import JsonOutputParser
from pydantic import BaseModel, Field

from app.core.config import settings
from app.services.github.github_client import GithubClient
from app.services.ai.ai_docs_site_generator import AiDocsBlogGenerator

logger = logging.getLogger(__name__)

# [Schema Definition]
class RecommendedFile(BaseModel):
    path: str = Field(description="The exact file path")
    reason: str = Field(description="Reason for selection")
    score: int = Field(description="Relevance score (0-100)")

class RecommendationResult(BaseModel):
    files: List[RecommendedFile] = Field(description="List of selected files")

class DocsGeneratorService:
    def __init__(self, token: str):
        self.gh = GithubClient(token)
        self.ai_generator = AiDocsBlogGenerator()
        
        # 스캔용 LLM
        # [Note] gpt-5-nano 대신 gpt-4o 사용 (존재하지 않는 모델명 방지)
        self.scanner_llm = ChatOpenAI(
            model="gpt-4o", 
            api_key=settings.OPENAI_API_KEY,
            temperature=0
        )

    # =================================================================
    # [Logic 1] AI File Scanning (Async & Worker Compatible)
    # =================================================================
    async def recommend_related_files(
        self, 
        repo_name: str, 
        branch: str, 
        doc_title: str,       # [Fix] Worker 호출 인자명과 일치 (title -> doc_title)
        doc_context: str = "", # [Fix] Worker 호출 인자명과 일치 (context -> doc_context)
        doc_path: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        
        logger.info(f"\n[DocsAI] 🚀 [Step 1] Start AI Scan")
        logger.info(f"[DocsAI] 🎯 Repo: {repo_name} ({branch})")
        logger.info(f"[DocsAI] 📝 Target Doc: {doc_title}")
        logger.info(f"[DocsAI] 🗣️ User Context: {doc_context}")
        
        # 1. GitHub 데이터 수집
        logger.info("[DocsAI] 📡 Fetching GitHub Data (Tree, Readme, Tech)...")
        # GithubClient에 fetch_all_file_paths 등이 구현되어 있어야 함
        all_files = await self.gh.fetch_all_file_paths(repo_name, branch)
        
        try:
            readme_content = await self.gh.analyze_readme(repo_name, branch)
            tech_stack = await self.gh.analyze_tech_stack(repo_name, branch)
            logger.info(f"[DocsAI] ✅ README & Tech Stack fetched. (Tech: {str(tech_stack)[:50]}...)")
        except Exception as e:
            logger.warning(f"[DocsAI] ⚠️ Failed to fetch metadata: {e}")
            readme_content = "Not available"
            tech_stack = "Not available"

        # 2. 필터링
        filtered_files = [f for f in all_files if not self._is_ignored(f)]
        logger.info(f"[DocsAI] 🧹 Files Filtered: {len(all_files)} -> {len(filtered_files)} candidates.")

        # 3. 파일 트리 문자열 생성 (Max 3000개)
        safe_file_list = filtered_files[:3000]
        file_tree_str = "\n".join(safe_file_list)

        # 4. LLM 호출
        ai_picks = {}
        try:
            logger.info("[DocsAI] 🧠 Asking AI Scanner for recommendations...")
            ai_picks = await self._invoke_llm_scanner(
                file_list_str=file_tree_str,
                readme_summary=readme_content[:1500], # 너무 길면 자름
                tech_stack=str(tech_stack),
                doc_title=doc_title,
                user_context=doc_context
            )
            logger.info(f"[DocsAI] 🤖 AI Selected {len(ai_picks)} files: {list(ai_picks.keys())}")
        except Exception as e:
            logger.error(f"[DocsAI] ❌ AI Scan Error: {e}")
            import traceback
            logger.error(traceback.format_exc())

        # 5. 결과 매핑 (트리 구조용 플랫 리스트 반환)
        flat_tree_result = []
        for path in filtered_files:
            rec_data = ai_picks.get(path)
            item = {
                "path": path,
                "name": os.path.basename(path),
                "type": "file",
                "recommended": bool(rec_data),
                "score": rec_data['score'] if rec_data else 0,
                "reason": rec_data['reason'] if rec_data else ""
            }
            flat_tree_result.append(item)

        flat_tree_result.sort(key=lambda x: x['score'], reverse=True)
        logger.info(f"[DocsAI] 📤 Returning {len(flat_tree_result)} items to Frontend.\n")
        return flat_tree_result

    # ---------------------------------------------------------------
    # [Scanner] LangChain Prompt Logic
    # ---------------------------------------------------------------
    async def _invoke_llm_scanner(
        self, 
        file_list_str: str, 
        readme_summary: str, 
        tech_stack: str, 
        doc_title: str, 
        user_context: str
    ) -> Dict[str, dict]:
        
        parser = JsonOutputParser(pydantic_object=RecommendationResult)

        system_prompt = """
        You are a Senior Software Architect.
        Select 3 to 7 source code files from the list that are CRITICAL to writing the documentation topic.
        """

        human_prompt = """
        [Project Info]
        Tech Stack: {tech_stack}
        Readme: {readme_summary}

        [Documentation Goal]
        Title: "{doc_title}"
        User Context: "{user_context}"

        [Repository File List]
        {file_list_str}

        [Task]
        Return the relevant files in JSON format.
        {format_instructions}
        """

        prompt = ChatPromptTemplate.from_messages([
            ("system", system_prompt),
            ("human", human_prompt),
        ])

        chain = prompt | self.scanner_llm | parser
        
        result = await chain.ainvoke({
            "tech_stack": tech_stack,
            "readme_summary": readme_summary,
            "doc_title": doc_title,
            "user_context": user_context,
            "file_list_str": file_list_str,
            "format_instructions": parser.get_format_instructions()
        })
        
        mapping = {}
        for item in result.get('files', []):
            mapping[item['path']] = {'score': item['score'], 'reason': item['reason']}
            
        return mapping

    def _is_ignored(self, path: str) -> bool:
        ignored_ext = {
            '.png', '.jpg', '.jpeg', '.gif', '.svg', '.ico', '.pdf', '.zip', '.tar', '.gz', 
            '.woff', '.ttf', '.mp4', '.lock', '.txt', '.map', '.min.js', '.css', '.scss',
            '.json', '.xml', '.yml', '.yaml' # 설정 파일도 일단 제외 (필요시 제거)
        }
        ignored_dirs = {
            'node_modules/', 'dist/', 'build/', '.git/', '__pycache__/', 'venv/', '_site/', 'docs/', 
            '.github/', 'public/', 'assets/'
        }
        if any(path.endswith(ext) for ext in ignored_ext): return True
        if any(d in path for d in ignored_dirs): return True
        return False

    # =================================================================
    # [Logic 2] Content Generation (Log Added + Context Injection)
    # =================================================================
    async def generate_content(
        self, 
        repo_name: str, 
        branch: str, 
        doc_path: str, 
        reference_files: List[str], 
        user_prompt: str
    ) -> str:
        
        logger.info(f"\n[DocsAI] 🚀 [Step 2] Start Content Generation")
        logger.info(f"[DocsAI] 📚 Reference Files ({len(reference_files)}): {reference_files}")
        
        # 1. [보강] 프로젝트 컨텍스트(README/Tech) 다시 가져오기 (Writer에게도 정보를 주기 위해)
        logger.info("[DocsAI] 📡 Fetching Project Context for Writer...")
        readme_task = self.gh.analyze_readme(repo_name, branch)
        tech_task = self.gh.analyze_tech_stack(repo_name, branch)
        
        # 2. 파일 내용 가져오기 (병렬)
        content_tasks = [self.gh.fetch_raw_content(repo_name, f, branch) for f in reference_files]
        
        # 모든 요청 병렬 실행
        results = await asyncio.gather(readme_task, tech_task, *content_tasks)
        
        readme_content = results[0]
        tech_stack = results[1]
        files_content = results[2:] # 나머지는 파일 내용들
        
        logger.info(f"[DocsAI] ✅ Context & File Contents Fetched.")

        # 3. 소스 코드 컨텍스트 조립
        code_context_str = ""
        for path, code in zip(reference_files, files_content):
            # 토큰 절약을 위해 파일당 길이 제한 (예: 6000자)
            snippet = code[:6000] + ("\n...(truncated)" if len(code) > 6000 else "")
            code_context_str += f"\n### File: {path}\n```\n{snippet}\n```\n"

        logger.info(f"[DocsAI] 🧩 Code Context Size: {len(code_context_str)} chars")

        # 4. Writer LLM 프롬프트 구성
        system_prompt = "You are an expert Technical Writer. Write a comprehensive documentation page based on the provided code and context."
        
        user_input = f"""
        [Target Document]
        File Path: {doc_path}
        User Instructions: "{user_prompt}"
        
        [Project Overview]
        Tech Stack: {tech_stack}
        README Summary: {str(readme_content)[:1000]}
        
        [Reference Source Code]
        {code_context_str}
        
        [Output Requirements]
        - Format: Markdown
        - Language: Korean (한국어)
        - Structure: Introduction -> Implementation Details -> Key Functions -> Usage Examples.
        - Use code snippets from the reference code to explain.
        """
        
        logger.info("[DocsAI] 🧠 Sending request to Writer LLM...")
        
        # 5. 생성 요청 (AiDocsBlogGenerator 인스턴스 활용)
        result_md = await self.ai_generator.generate_content(system_prompt, user_input)
        
        logger.info(f"[DocsAI] ✅ Generation Complete. (Length: {len(result_md)})")
        return result_md