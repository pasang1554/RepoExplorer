from fastapi import APIRouter
from app.schemas.requests import QueryRequest, RepoIdRequest
from app.agents.graph import query_agent, generate_docs_agent, vibe_check_agent
from app.core.logging import logger

router = APIRouter()

@router.post("/query")
async def ask_question(request: QueryRequest):
    try:
        result = await query_agent(request.repo_id, request.question)
        return result
    except Exception as e:
        logger.exception(f"Query pipeline failed for repo_id={request.repo_id}: {e}")
        return {
            "answer": (
                "The AI service could not complete the request, so a full answer is not available right now. "
                "Please verify your Groq API key and try again."
            ),
            "sources": [],
        }

@router.post("/generate-docs")
async def generate_docs(request: RepoIdRequest):
    try:
        result = await generate_docs_agent(request.repo_id)
        return result
    except Exception as e:
        logger.exception(f"Doc gen failed: {e}")
        return {"markdown": "# Error\nFailed to generate documentation."}

@router.get("/vibe-check")
async def get_vibe_check(repo_id: str):
    try:
        result = await vibe_check_agent(repo_id)
        return result
    except Exception as e:
        logger.exception(f"Vibe check failed: {e}")
        return {"score": "Error", "vibe": "Failed to run vibe check."}
