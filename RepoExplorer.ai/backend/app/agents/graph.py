from __future__ import annotations

from langchain_core.messages import HumanMessage

from app.core.logging import logger
from app.rag.vector_store import get_vector_store
from app.services.google_service import get_google_llm

MAX_DOCS = 15
MAX_CHARS_PER_DOC = 2000
MAX_CONTEXT_CHARS = 30000


def _format_context(repo_id: str, question: str) -> tuple[str, list[str]]:
    vector_store = get_vector_store(repo_id)
    retriever = vector_store.as_retriever(search_kwargs={"k": MAX_DOCS})
    docs = retriever.invoke(question)

    sources: list[str] = []
    context_parts: list[str] = []
    total_chars = 0

    for doc in docs:
        source = doc.metadata.get("source", "Unknown")
        if source not in sources:
            sources.append(source)

        remaining_chars = MAX_CONTEXT_CHARS - total_chars
        if remaining_chars <= 0:
            break

        snippet = doc.page_content[: min(MAX_CHARS_PER_DOC, remaining_chars)]
        context_part = f"File: {source}\nContent:\n{snippet}"
        context_parts.append(context_part)
        total_chars += len(context_part)

    return "\n\n".join(context_parts), sources


def _build_fallback_answer(question: str, context: str, sources: list[str]) -> str:
    short_context = context[:1600].strip()
    source_list = ", ".join(sources[:3]) if sources else "the indexed repository files"
    return (
        "Google Gemini is unavailable right now, so here is a local fallback summary.\n\n"
        f"Question: {question}\n\n"
        f"Relevant sources: {source_list}\n\n"
        "Retrieved code context:\n"
        f"{short_context}"
    )


async def query_agent(repo_id: str, question: str) -> dict:
    context, sources = _format_context(repo_id, question)

    if not context:
        return {
            "answer": "I could not find relevant code in the indexed repository for that question.",
            "sources": [],
        }

    try:
        llm = get_google_llm()
        prompt = (
            "You are helping explain a code repository.\n"
            "Answer the user's question using only the repository context below.\n"
            "If the answer is uncertain, say so briefly.\n\n"
            f"Question:\n{question}\n\n"
            f"Repository context:\n{context}"
        )

        response = await llm.ainvoke([HumanMessage(content=prompt)])
        answer = response.content if isinstance(response.content, str) else str(response.content)
    except Exception as exc:
        logger.error(f"Google Gemini query failed: {str(exc)}")
        logger.warning(f"Using local fallback answer due to error: {exc}")
        answer = _build_fallback_answer(question, context, sources)

    return {
        "answer": answer,
        "sources": sources,
    }

async def generate_docs_agent(repo_id: str) -> dict:
    context, _ = _format_context(repo_id, "architecture endpoints components database core configuration setup")
    
    if not context:
        return {"markdown": "# Documentation\n\nNo code found in the repository."}
        
    try:
        llm = get_google_llm()
        prompt = (
            "You are an expert technical writer. Based on the following code context from a repository, "
            "write a comprehensive, beautifully formatted `README.md` for this project. "
            "Include an elegant title, Badges (fake or real), Overview, Architecture, Tech Stack, and Getting Started sections. "
            "Use emojis to make it look premium. Do NOT say 'Here is your readme' or use markdown code fences around the entire output. "
            "Just output the raw markdown content directly.\n\n"
            f"Repository context:\n{context}"
        )

        response = await llm.ainvoke([HumanMessage(content=prompt)])
        markdown = response.content if isinstance(response.content, str) else str(response.content)
        # Strip outer markdown code blocks if the AI accidentally wrapped everything
        if markdown.startswith("```markdown"):
            markdown = markdown[11:]
        if markdown.endswith("```"):
            markdown = markdown[:-3]
    except Exception as exc:
        logger.error(f"Doc pipeline failed: {str(exc)}")
        markdown = "# Error\n\nFailed to generate docs due to an AI service error."
        
    return {"markdown": markdown.strip()}

async def vibe_check_agent(repo_id: str) -> dict:
    context, _ = _format_context(repo_id, "code quality style architecture structure complexity")
    
    if not context:
        return {"vibe": "A ghost town. No code found.", "score": "N/A"}
        
    try:
        llm = get_google_llm()
        prompt = (
            "You are a brutally honest senior developer doing a quick 'Vibe Check' on a repository. "
            "Based on the following code context, give a short, funny 1-2 sentence impression of the code quality. "
            "Also provide a 'score' in the format of A+, B-, F, etc. "
            "Return EXACTLY in this format:\n"
            "Score: [grade]\n"
            "Vibe: [1-2 sentences]\n\n"
            f"Context:\n{context}"
        )
        
        response = await llm.ainvoke([HumanMessage(content=prompt)])
        content = response.content if isinstance(response.content, str) else str(response.content)
        
        lines = content.strip().split('\n')
        score = "N/A"
        vibe = "Could not determine the vibe."
        for line in lines:
            if line.startswith("Score:"):
                score = line.replace("Score:", "").strip()
            elif line.startswith("Vibe:"):
                vibe = line.replace("Vibe:", "").strip()
                
        return {"score": score, "vibe": vibe}
    except Exception as exc:
        logger.error(f"Vibe check failed: {str(exc)}")
        return {"score": "Error", "vibe": "The AI refused to read this spaghetti code."}
