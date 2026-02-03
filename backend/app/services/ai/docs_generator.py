import os
import asyncio
import json
import logging
import re
import yaml
import sys
from typing import List, Dict, Any, Optional

# LangChain imports
import langchain
from langchain_openai import ChatOpenAI
from langchain_core.output_parsers import JsonOutputParser
from langchain_core.messages import SystemMessage, HumanMessage
from pydantic import BaseModel, Field

from app.core.config import settings
from app.services.github.github_client import GithubClient
from app.services.ai.ai_docs_site_generator import AiDocsBlogGenerator

# [Debugger Setup]
# 로그 레벨 설정
logger = logging.getLogger(__name__)
logger.setLevel(logging.INFO)

# -------------------------------------------------------------------------
# [Schemas]
# -------------------------------------------------------------------------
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
        
        # 모델 설정
        self.scanner_llm = ChatOpenAI(
            model="gpt-4o",
            api_key=settings.OPENAI_API_KEY,
            temperature=0
        )

    # -------------------------------------------------------------------------
    # [NUCLEAR LOGGING] 강제 출력 함수
    # -------------------------------------------------------------------------
    def _force_print(self, title: str, content: str):
        try:
            separator = "=" * 60
            log_message = f"\n{separator}\n[DEBUG: {title}]\n{separator}\n{content}\n{separator}\n"
            sys.__stdout__.write(log_message)
            sys.__stdout__.flush()
        except Exception:
            pass

    # -------------------------------------------------------------------------
    # Helper Methods
    # -------------------------------------------------------------------------
    def _parse_front_matter(self, content: str) -> (dict, str):
        front_matter = {}
        body = content or ""
        pattern = r"^---\s+(.*?)\s+---\s+(.*)$"
        match = re.search(pattern, body, re.DOTALL)
        if match:
            yaml_text = match.group(1)
            body_text = match.group(2)
            try:
                front_matter = yaml.safe_load(yaml_text)
                return front_matter, body_text
            except Exception as e:
                logger.warning(f"YAML parsing failed: {e}")
        return front_matter, body

    def _is_ignored(self, path: str) -> bool:
        ignored_ext = {
            '.png', '.jpg', '.jpeg', '.gif', '.svg', '.ico', '.pdf', '.zip', '.tar', '.gz', 
            '.woff', '.ttf', '.mp4', '.lock', '.txt', '.map', '.min.js', '.css', '.scss',
            '.json', '.xml', '.yml', '.yaml'
        }
        ignored_dirs = {
            'node_modules/', 'dist/', 'build/', '.git/', '__pycache__/', 'venv/', '_site/', 'docs/', 
            '.github/', 'public/', 'assets/'
        }
        if any(path.endswith(ext) for ext in ignored_ext): return True
        if any(d in path for d in ignored_dirs): return True
        return False

    # -------------------------------------------------------------------------
    # [Logic 1] AI File Scanning
    # -------------------------------------------------------------------------
    async def recommend_related_files(
        self, 
        repo_name: str, 
        branch: str, 
        doc_title: str, 
        doc_context: str = "", 
        doc_path: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        
        self._force_print("STEP 1: SCANNER START", f"Repo: {repo_name}\nGoal: {doc_title}")
        
        all_files = await self.gh.fetch_all_file_paths(repo_name, branch)
        filtered = [f for f in all_files if not self._is_ignored(f)]
        file_tree = "\n".join(filtered[:3000])
        
        try:
            readme = await self.gh.analyze_readme(repo_name, branch)
            tech = await self.gh.analyze_tech_stack(repo_name, branch)
        except:
            readme, tech = "N/A", "N/A"

        self._force_print("SCANNER INPUTS", f"Files: {len(filtered)}\nTech: {tech}\nContext: {doc_context}")

        ai_picks = await self._invoke_llm_scanner(
            file_list_str=file_tree,
            readme_summary=str(readme)[:1500],
            tech_stack=str(tech),
            doc_title=doc_title,
            user_context=doc_context
        )
        
        result = []
        for path in filtered:
            if path in ai_picks:
                d = ai_picks[path]
                result.append({
                    "path": path, 
                    "name": os.path.basename(path), 
                    "type": "file",
                    "recommended": True, 
                    "score": d['score'], 
                    "reason": d['reason']
                })
        result.sort(key=lambda x: x['score'], reverse=True)
        
        self._force_print("SCANNER RESULT", f"Selected: {len(result)} files")
        return result

    async def _invoke_llm_scanner(self, file_list_str, readme_summary, tech_stack, doc_title, user_context):
        parser = JsonOutputParser(pydantic_object=RecommendationResult)
        format_instructions = parser.get_format_instructions()
        
        system_content = "You are a Senior Software Architect. Select 3-7 files relevant to the documentation topic."
        
        human_content = f"""
        [Project Info]
        Stack: {tech_stack}
        Readme: {readme_summary}

        [Goal]
        Title: {doc_title}
        Context: {user_context}

        [Files]
        {file_list_str}

        [Task]
        Return the relevant files in JSON format.
        {format_instructions}
        """
        
        messages = [
            SystemMessage(content=system_content),
            HumanMessage(content=human_content)
        ]
        
        response = await self.scanner_llm.ainvoke(messages)
        
        try:
            parsed_result = parser.parse(response.content)
            return {item['path']: {'score': item['score'], 'reason': item['reason']} for item in parsed_result.get('files', [])}
        except Exception as e:
            logger.error(f"Scanner Parse Error: {e}")
            return {}


    # =================================================================
    # [Logic 2] Content Generation (Table Logic Fixed & Optimized)
    # =================================================================
    async def generate_content(
        self, 
        repo_name: str, 
        branch: str, 
        doc_path: Optional[str], 
        reference_files: List[str], 
        user_prompt: Optional[str] = "",
        doc_title: Optional[str] = None,
        doc_context: Optional[str] = None
    ) -> str:
        
        safe_doc_path = doc_path
        if not safe_doc_path:
            safe_doc_path = "new_document.md"
            self._force_print("WARNING", "doc_path was None/Empty. Defaulting to 'new_document.md'")

        self._force_print("STEP 2: GENERATOR START", f"Target: {safe_doc_path}")
        
        # 1. Fetch Data
        target_file_task = self.gh.fetch_raw_content(repo_name, safe_doc_path, branch)
        unique_refs = [f for f in reference_files if f != safe_doc_path]
        ref_tasks = [self.gh.fetch_raw_content(repo_name, f, branch) for f in unique_refs]
        
        readme_task = self.gh.analyze_readme(repo_name, branch)
        tech_task = self.gh.analyze_tech_stack(repo_name, branch)
        
        results = await asyncio.gather(readme_task, tech_task, target_file_task, *ref_tasks)
        
        readme_content = results[0]
        tech_stack = results[1]
        raw_target_content = results[2] or "" 
        ref_contents = results[3:] 
        
        # 2. Parse & Context
        fm_data, body_content = self._parse_front_matter(raw_target_content)
        
        final_title = doc_title or fm_data.get('title')
        if not final_title:
            base = os.path.basename(safe_doc_path).rsplit('.', 1)[0]
            final_title = base.replace("-", " ").replace("_", " ").title()
            
        user_instruction = user_prompt if user_prompt else doc_context
        if not user_instruction:
            user_instruction = "Analyze the provided source codes deeply and create a structured Wiki documentation."

        # 3. [PROMPT ENGINEERING - TABLE FIX]
        
        # (1) 파일 유형별 분석 가이드
        analysis_guideline = """
        [ANALYSIS STRATEGY]
        Analyze the [REFERENCE SOURCES] based on their file types:
        1. **Router/Urls**: Create a Markdown TABLE of `[Route Path]`, `[HTTP Method]`, `[Handler Function]`, `[Purpose]`.
        2. **API/Views/Controllers**: Create a TABLE of `[Endpoint]`, `[Input Params]`, `[Response Model]`, `[Logic Summary]`.
        3. **Models/Schemas**: Create a TABLE of `[Field Name]`, `[Type]`, `[Constraints]`, `[Description]`.
        4. **Business Logic/Services**: Analyze the core logic flow. **MUST Use Mermaid flowcharts** (`graph TD`) to visualize the process.
        """

        # (2) Just-the-Docs 스타일 가이드 (테이블 포맷 예시 추가)
        style_guide = """
        [STYLE RULES - Just the Docs]
        1. **Language**: **KOREAN (한국어)**. Use a professional, technical tone (e.g., "제공합니다", "구현되어 있습니다").
        2. **Badges**: Use labels for status/type. Syntax: `{: .label .label-blue }`
        3. **Callouts**: Use blockquotes `> **Note**:` for important notes.
        4. **Mermaid**: Logic flows MUST be visualized using Mermaid diagrams.
        
        5. **Tables (STRICT FORMAT)**: 
           - You MUST use GFM pipe tables with alignment.
           - Format MUST be exactly like this:
             | head1        | head two          | three |
             |:-------------|:------------------|:------|
             | ok           | good swedish fish | nice  |
             | out of stock | good and plenty   | nice  |
           - **Alignment row (`|:---|`) is MANDATORY.**
        """

        # (3) 문서 구조 템플릿
        structure_template = f"""
        [Output Structure]
        ---
        title: {final_title}
        description: Generated by Eggit AI
        layout: default
        ---
        
        # {final_title}
        
        ## 1. 개요 (Overview)
        (Summarize the role of this module/feature within the project `{repo_name}`. Use badges for key technologies.)
        
        ## 2. 아키텍처 및 로직 (Architecture & Logic)
        (Explain the internal logic flow. **Insert a Mermaid diagram here** describing the process.)
        
        ## 3. 핵심 컴포넌트 분석 (Key Components)
        (Detailed analysis of the code. **Use Markdown TABLES here**. Do not just paste code snippets.)
        
        ### 3.1 주요 함수/클래스
        - **설명**: ...
        - **테이블**: (Arguments, Return Types, etc.)
        
        ## 4. 사용 예시 (Usage Examples)
        (Provide code snippets or API usage examples based on the analysis.)
        
        ## 5. 설정 및 의존성 (Configuration)
        - **환경 변수**: (Markdown Table)
        - **라이브러리**: ...
        """

        # (4) 시스템 프롬프트
        system_prompt = f"""
        You are a **Principal Software Architect** and **Technical Writer** specializing in "Just the Docs" Jekyll themes.
        
        **YOUR MISSION**:
        1. **Understand Intent**: Use the **[CURRENT DRAFT INFO]** (Title, Frontmatter, short content) ONLY to understand *what* the user wants to write about.
        2. **Deep Analysis**: Use the **[REFERENCE SOURCES]** as your primary source of truth. Analyze these files deeply to generate the content. The output must be based on these files.
        3. **Rich Output**: Create a detailed, professional technical document (Wiki style) with Tables, Diagrams, and structured explanations.
        4. **Language**: Output strictly in **KOREAN (한국어)**.
        
        {analysis_guideline}
        {style_guide}
        {structure_template}
        """
        
        # (5) 유저 컨텍스트
        draft_hint = doc_context if doc_context else raw_target_content
        current_draft_context = f"""
        ### 📌 [CURRENT DRAFT INFO] (Title: {final_title})
        (Use this only to understand the topic and intent. Do NOT just repeat this.)
        ```markdown
        {draft_hint[:3000]} 
        ```
        """

        ref_context_str = ""
        for path, code in zip(unique_refs, ref_contents):
            safe_code = code or ""
            snippet = safe_code[:30000] + ("\n...(truncated)" if len(safe_code) > 30000 else "")
            ref_context_str += f"\n### 🔗 [REFERENCE SOURCE] {path}\n```\n{snippet}\n```\n"

        user_input_context = f"""
        [Task Metadata]
        - **Target File**: {safe_doc_path}
        - **User Request**: "{user_instruction}"
        
        [Project Context]
        - **Tech Stack**: {tech_stack}
        
        {current_draft_context}
        
        [REFERENCE SOURCES - ANALYZE DEEPLY]
        {ref_context_str}
        
        [Final Instruction]
        Synthesize the **[REFERENCE SOURCES]** into a structured Wiki page titled **"{final_title}"**.
        Focus on the **'Why'** (Rationale) and **'How it works'** (Logic Flow).
        **Strictly follow the [Output Structure] and use KOREAN.**
        """
        
        # ------------------------------------------------------------------
        # [NUCLEAR DEBUGGING]
        # ------------------------------------------------------------------
        
        summary_log = f"""
[DEBUG SNAPSHOT]
- Target File: {safe_doc_path}
- Title: {final_title}
- System Prompt Len: {len(system_prompt)}
- User Context Len: {len(user_input_context)}
- Ref Files: {len(unique_refs)}
"""
        self._force_print("GENERATOR INPUTS", summary_log)

        try:
            with open("last_ai_prompt_debug.txt", "w", encoding="utf-8") as f:
                f.write(f"=== SYSTEM PROMPT ===\n{system_prompt}\n\n{'='*50}\n\n=== USER CONTEXT ===\n{user_input_context}")
            self._force_print("DEBUG FILE", f"Saved full prompt to: {os.path.abspath('last_ai_prompt_debug.txt')}")
        except Exception as e:
            self._force_print("DEBUG FILE ERROR", str(e))

        logger.info("[DocsAI] 🧠 Sending request to Writer LLM...")
        result_md = await self.ai_generator.generate_content(system_prompt, user_input_context)
        
        self._force_print("COMPLETE", f"Generated Length: {len(result_md)}")
        return result_md