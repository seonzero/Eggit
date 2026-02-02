import os
import asyncio
import json
from typing import List, Dict, Any, Optional

# LangChain imports
from langchain_openai import ChatOpenAI
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import JsonOutputParser
from pydantic import BaseModel, Field

from app.core.config import settings
from app.services.github.github_client import GithubClient
from app.services.ai.ai_docs_site_generator import AiDocsBlogGenerator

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
        
        # 스캔용 LLM (gpt-4o-mini)
        self.scanner_llm = ChatOpenAI(
            model="gpt-5-nano", 
            api_key=settings.OPENAI_API_KEY,
            temperature=0
        )

    # =================================================================
    # [Logic 1] AI File Scanning (Log Added)
    # =================================================================
    async def recommend_related_files(
        self, 
        repo_name: str, 
        branch: str, 
        title: str, 
        context: str = "",
        doc_path: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        
        print(f"\n[DEBUG] 🚀 [Step 1] Start AI Scan")
        print(f"[DEBUG] 🎯 Repo: {repo_name} ({branch})")
        print(f"[DEBUG] 📝 Target Doc: {title}")
        print(f"[DEBUG] 🗣️ User Context: {context}")
        
        # 1. GitHub 데이터 수집
        print("[DEBUG] 📡 Fetching GitHub Data (Tree, Readme, Tech)...")
        all_files = await self.gh.fetch_all_file_paths(repo_name, branch)
        
        try:
            readme_content = await self.gh.analyze_readme(repo_name, branch)
            tech_stack = await self.gh.analyze_tech_stack(repo_name, branch)
            print(f"[DEBUG] ✅ README & Tech Stack fetched. (Tech: {tech_stack.replace(chr(10), ', ')[:50]}...)")
        except Exception as e:
            print(f"[DEBUG] ⚠️ Failed to fetch metadata: {e}")
            readme_content = "Not available"
            tech_stack = "Not available"

        # 2. 필터링
        filtered_files = [f for f in all_files if not self._is_ignored(f)]
        print(f"[DEBUG] 🧹 Files Filtered: {len(all_files)} -> {len(filtered_files)} candidates.")

        # 3. 파일 트리 문자열 생성 (Max 3000개)
        safe_file_list = filtered_files[:3000]
        file_tree_str = "\n".join(safe_file_list)

        # 4. LLM 호출
        ai_picks = {}
        try:
            print("[DEBUG] 🧠 Asking AI Scanner for recommendations...")
            ai_picks = await self._invoke_llm_scanner(
                file_list_str=file_tree_str,
                readme_summary=readme_content[:1500], # 너무 길면 자름
                tech_stack=tech_stack,
                doc_title=title,
                user_context=context
            )
            print(f"[DEBUG] 🤖 AI Selected {len(ai_picks)} files: {list(ai_picks.keys())}")
        except Exception as e:
            print(f"[DEBUG] ❌ AI Scan Error: {e}")
            import traceback
            traceback.print_exc()

        # 5. 결과 매핑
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
        print(f"[DEBUG] 📤 Returning {len(flat_tree_result)} items to Frontend.\n")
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
            '.woff', '.ttf', '.mp4', '.lock', '.txt', '.map', '.min.js', '.css', '.scss'
        }
        ignored_dirs = {
            'node_modules/', 'dist/', 'build/', '.git/', '__pycache__/', 'venv/', '_site/', 'docs/'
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
        
        print(f"\n[DEBUG] 🚀 [Step 2] Start Content Generation")
        print(f"[DEBUG] 📚 Reference Files ({len(reference_files)}): {reference_files}")
        
        # 1. [보강] 프로젝트 컨텍스트(README/Tech) 다시 가져오기 (Writer에게도 정보를 주기 위해)
        print("[DEBUG] 📡 Fetching Project Context for Writer...")
        readme_task = self.gh.analyze_readme(repo_name, branch)
        tech_task = self.gh.analyze_tech_stack(repo_name, branch)
        
        # 2. 파일 내용 가져오기 (병렬)
        content_tasks = [self.gh.fetch_raw_content(repo_name, f, branch) for f in reference_files]
        
        # 모든 요청 병렬 실행
        results = await asyncio.gather(readme_task, tech_task, *content_tasks)
        
        readme_content = results[0]
        tech_stack = results[1]
        files_content = results[2:] # 나머지는 파일 내용들
        
        print(f"[DEBUG] ✅ Context & File Contents Fetched.")

        # 3. 소스 코드 컨텍스트 조립
        code_context_str = ""
        for path, code in zip(reference_files, files_content):
            # 토큰 절약을 위해 파일당 길이 제한 (예: 6000자)
            snippet = code[:6000] + ("\n...(truncated)" if len(code) > 6000 else "")
            code_context_str += f"\n### File: {path}\n```\n{snippet}\n```\n"

        print(f"[DEBUG] 🧩 Code Context Size: {len(code_context_str)} chars")

        # 4. Writer LLM 프롬프트 구성
        system_prompt = "You are an expert Technical Writer. Write a comprehensive documentation page based on the provided code and context."
        
        user_input = f"""
        [Target Document]
        File Path: {doc_path}
        User Instructions: "{user_prompt}"
        
        [Project Overview]
        Tech Stack: {tech_stack}
        README Summary: {readme_content[:1000]}
        
        [Reference Source Code]
        {code_context_str}
        
        [Output Requirements]
        - Format: Markdown
        - Language: Korean (한국어)
        - Structure: Introduction -> Implementation Details -> Key Functions -> Usage Examples.
        - Use code snippets from the reference code to explain.
        """
        
        print("[DEBUG] 🧠 Sending request to Writer LLM...")
        
        # 5. 생성 요청
        result_md = await self.ai_generator.generate_content(system_prompt, user_input)
        
        print(f"[DEBUG] ✅ Generation Complete. (Length: {len(result_md)})")
        return result_md