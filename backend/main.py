from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import shutil
import zipfile
import os
import json
import subprocess
from pydantic import BaseModel
from typing import Optional

from parser.ast_parser import parse_codebase
from docs.generator import generate_markdown_docs
from ai.doc_enhancer import enhance_parsed_data
from search.vector_store import FAISSStore, extract_searchable_texts

app = FastAPI(title="AI Docs System")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For development; refine for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Define base paths
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(BASE_DIR, "data")
WORKSPACE_DIR = os.path.join(DATA_DIR, "workspace")
DOCS_DIR = os.path.join(DATA_DIR, "docs")
PARSED_JSON_PATH = os.path.join(DATA_DIR, "parsed.json")
INDEX_PATH = os.path.join(DATA_DIR, "index.faiss")
METADATA_PATH = os.path.join(DATA_DIR, "metadata.json")

# Ensure directories exist
os.makedirs(DATA_DIR, exist_ok=True)
os.makedirs(WORKSPACE_DIR, exist_ok=True)
os.makedirs(DOCS_DIR, exist_ok=True)

class RepoRequest(BaseModel):
    repo_url: str

class SearchRequest(BaseModel):
    query: str
    top_k: int = 5

@app.get("/")
def root():
    return {"message": "AI Docs System API is running."}

@app.post("/upload/zip")
async def upload_zip(file: UploadFile = File(...)):
    """Upload a zipped codebase and extract it."""
    zip_path = os.path.join(DATA_DIR, "uploaded.zip")
    with open(zip_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    # Clean and recreate workspace
    shutil.rmtree(WORKSPACE_DIR, ignore_errors=True)
    os.makedirs(WORKSPACE_DIR, exist_ok=True)
    
    try:
        with zipfile.ZipFile(zip_path, 'r') as zip_ref:
            zip_ref.extractall(WORKSPACE_DIR)
        return {"message": "ZIP uploaded and extracted successfully", "workspace": WORKSPACE_DIR}
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to extract zip: {e}")

@app.post("/upload/github")
async def upload_github(req: RepoRequest):
    """Clone a GitHub repository."""
    shutil.rmtree(WORKSPACE_DIR, ignore_errors=True)
    os.makedirs(WORKSPACE_DIR, exist_ok=True)
    
    try:
        subprocess.run(["git", "clone", req.repo_url, WORKSPACE_DIR], check=True, capture_output=True)
        return {"message": "GitHub repository cloned successfully.", "workspace": WORKSPACE_DIR}
    except subprocess.CalledProcessError as e:
        raise HTTPException(status_code=400, detail=f"Failed to clone repository. {e.stderr.decode()}")

@app.post("/parse")
async def parse():
    """Run the AST parser on the workspace and save parsed data."""
    if not os.path.exists(WORKSPACE_DIR) or not os.listdir(WORKSPACE_DIR):
        raise HTTPException(status_code=400, detail="Workspace is empty. Please upload first.")
        
    parsed_data = parse_codebase(WORKSPACE_DIR, output_file=PARSED_JSON_PATH)
    return {"message": "Codebase parsed successfully.", "num_files_parsed": len(parsed_data)}

@app.post("/enhance")
async def enhance():
    """Enhance parsed data docstrings using AI."""
    if not os.path.exists(PARSED_JSON_PATH):
        raise HTTPException(status_code=400, detail="Parsed data not found. Please run /parse first.")
        
    if not os.environ.get("OPENAI_API_KEY"):
        raise HTTPException(status_code=400, detail="OPENAI_API_KEY is not set.")
        
    with open(PARSED_JSON_PATH, "r", encoding="utf-8") as f:
        parsed_data = json.load(f)
        
    enhanced_data = enhance_parsed_data(parsed_data)
    
    with open(PARSED_JSON_PATH, "w", encoding="utf-8") as f:
        json.dump(enhanced_data, f, indent=2)
        
    return {"message": "Documentation enhanced successfully."}
    
@app.post("/generate-docs")
async def generate_docs():
    """Generate Markdown documentation from parsed data."""
    if not os.path.exists(PARSED_JSON_PATH):
        raise HTTPException(status_code=400, detail="Parsed data not found. Please run /parse first.")
        
    with open(PARSED_JSON_PATH, "r", encoding="utf-8") as f:
        parsed_data = json.load(f)
        
    generate_markdown_docs(parsed_data, DOCS_DIR)
    
    return {"message": "Markdown docs generated successfully.", "docs_path": DOCS_DIR}

@app.post("/index")
async def build_index():
    """Build the FAISS search index from parsed data."""
    if not os.path.exists(PARSED_JSON_PATH):
        raise HTTPException(status_code=400, detail="Parsed data not found. Please run /parse first.")
        
    if not os.environ.get("OPENAI_API_KEY"):
        raise HTTPException(status_code=400, detail="OPENAI_API_KEY is not set. Required for embeddings.")
        
    with open(PARSED_JSON_PATH, "r", encoding="utf-8") as f:
        parsed_data = json.load(f)
        
    texts, metadatas = extract_searchable_texts(parsed_data)
    
    # Remove old index before creating a new one
    if os.path.exists(INDEX_PATH):
        os.remove(INDEX_PATH)
    if os.path.exists(METADATA_PATH):
        os.remove(METADATA_PATH)
        
    store = FAISSStore(INDEX_PATH, METADATA_PATH)
    store.add_texts(texts, metadatas)
    
    return {"message": "Search index built successfully.", "total_indexed_items": len(texts)}

@app.post("/search")
async def search(req: SearchRequest):
    """Search the codebase using the FAISS index."""
    if not os.path.exists(INDEX_PATH):
        raise HTTPException(status_code=400, detail="Search index not found. Please run /index first.")
        
    store = FAISSStore(INDEX_PATH, METADATA_PATH)
    results = store.search(req.query, k=req.top_k)
    return {"results": results}
