const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL?.trim() || "https://repoexplorer-ai.onrender.com/api";

export async function ingestRepo(repoUrl: string) {
    const response = await fetch(`${API_BASE_URL}/repo/ingest`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repo_url: repoUrl }),
    });
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || "Failed to ingest repository");
    }
    return response.json();
}

export async function queryRepo(repoId: string, question: string) {
    const response = await fetch(`${API_BASE_URL}/ai/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repo_id: repoId, question }),
    });
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || "Failed to get answer from AI");
    }
    return response.json();
}

export async function getFileContent(repoId: string, filePath: string) {
    const response = await fetch(`${API_BASE_URL}/repo/content?repo_id=${encodeURIComponent(repoId)}&file_path=${encodeURIComponent(filePath)}`);
    if (!response.ok) {
        throw new Error("Failed to fetch file content");
    }
    return response.json();
}

export async function generateDocs(repoId: string) {
    const response = await fetch(`${API_BASE_URL}/ai/generate-docs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repo_id: repoId }),
    });
    if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.detail || "Failed to generate documentation");
    }
    return response.json();
}

export async function getVibeCheck(repoId: string) {
    const response = await fetch(`${API_BASE_URL}/ai/vibe-check?repo_id=${encodeURIComponent(repoId)}`);
    if (!response.ok) {
        throw new Error("Failed to fetch vibe check");
    }
    return response.json();
}
