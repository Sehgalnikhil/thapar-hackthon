# 📚 AI-Powered Documentation System

An end-to-end MVP system that automatically parses a codebase, generates structured documentation, enhances it using AI, and enables intelligent semantic search using FAISS vector indexing.

## 🌟 Features

1. **Flexible Uploads**: Upload via a ZIP file or simply paste a GitHub repo URL.
2. **Automated AST Parsing**: Extracts functions, classes, methods, docstrings, and their signatures across the entire repository.
3. **AI Enhancement Layer**: Leverages OpenAI to generate simplified explanations and examples for all undocumented (or documented) functions.
4. **Markdown Documentation Generator**: Automatically converts the parsed JSON to clean, readable Markdown formats.
5. **Semantic Codebase Search**: Ask your codebase clear queries (e.g., *"How is the user logged in?"*) and FAISS will pull the exact function or class by measuring embedding similarity.
6. **Minimal Streamlit Frontend**: Fast and clean UI to test the pipeline.

---

## ⚙️ Tech Stack

- **Backend:** FastAPI (Python)
- **Parser:** Python `ast` Module
- **AI Enhancement & Embeddings:** OpenAI (`gpt-3.5-turbo` & `text-embedding-3-small`)
- **Semantic Search:** FAISS (CPU)
- **Frontend:** Streamlit
- **Docs Storage:** Local JSON & `.md` markdown files.

---

## 🚀 Setup & Local Deployment

### Prerequisites
- Python 3.10+
- `git`
- OpenAI API Key

### 1. Install Dependencies
```bash
pip install -r requirements.txt
```

### 2. Set API Key
Export your OpenAI API Key before running.
```bash
export OPENAI_API_KEY="sk-your-key"
```

### 3. Start Backend (FastAPI)
Run the backend in terminal:
```bash
uvicorn backend.main:app --reload
```
The API is now running on `http://localhost:8000`. You can visit `http://localhost:8000/docs` to test endpoints via Swagger UI.

### 4. Start Frontend (Streamlit)
In a *second terminal*, run:
```bash
streamlit run frontend/app.py
```
Open your browser at the default Streamlit URL, typically `http://localhost:8501`.

---

## 🧪 How to Use the Pipeline

1. **Upload** using either a GitHub Repo link or a ZIP file.
2. Click **Parse Codebase** to run the AST extractor.
3. *(Optional)* Click **Enhance Docs with AI** to use OpenAI to rewrite/explain your codebase components (requires OpenAI API key).
4. Click **Generate Markdown** to write `.md` summaries of your code inside `data/docs`.
5. Click **Build Search Index** to construct and populate the FAISS vector database.
6. **Search**: Type natural language queries into the right-hand search bar.

---

## ☁️ Deployment Guidelines (Production)

To deploy to production (Render/Railway/Streamlit Cloud):

**Backend (Render / Railway):**
- Set Build Command: `pip install -r requirements.txt`
- Set Start Command: `uvicorn backend.main:app --host 0.0.0.0 --port $PORT`
- *Make sure to add `OPENAI_API_KEY` to environment variables.*

**Frontend (Streamlit Cloud):**
- Point Streamlit Cloud at `frontend/app.py`.
- Add `API_URL` environment variable containing your deployed Backend URL (e.g. `https://your-fastapi-app.onrender.com`).
- Add `OPENAI_API_KEY` to the Streamlit secrets panel (if your frontend directly calls them, though here the backend does the LLM requests).

## 📝 Example Setup
Upload this very repository itself via its Github URL, or try a sample repository like `https://github.com/tiangolo/fastapi` to see it scale on parsing a larger system.
