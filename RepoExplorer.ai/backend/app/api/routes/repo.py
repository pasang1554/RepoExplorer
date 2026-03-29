from fastapi import APIRouter, HTTPException
from app.schemas.requests import IngestRequest
from app.rag.ingestion import ingest_repository

router = APIRouter()

@router.post("/ingest")
async def ingest_repo(request: IngestRequest):
    try:
        result = await ingest_repository(request.repo_url)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/content")
async def get_file_content(repo_id: str, file_path: str):
    from app.core.config import settings
    import os
    
    safe_repo_dir = os.path.abspath(os.path.join(settings.REPOS_DIR, repo_id))
    target_path = os.path.abspath(os.path.join(safe_repo_dir, file_path))
    
    if not target_path.startswith(safe_repo_dir):
        raise HTTPException(status_code=400, detail="Invalid path")
        
    if not os.path.exists(target_path):
        raise HTTPException(status_code=404, detail="File not found")
        
    try:
        with open(target_path, "r", encoding="utf-8") as f:
            return {"content": f.read()}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

