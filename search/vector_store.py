import faiss
import json
import os
from typing import List, Dict, Any, Tuple
from search.embeddings import get_embeddings

class FAISSStore:
    def __init__(self, index_path: str, metadata_path: str):
        self.index_path = index_path
        self.metadata_path = metadata_path
        self.dimension = 1536  # Dimension for text-embedding-3-small
        self.index = None
        self.metadata = []
        self._load()

    def _load(self) -> None:
        """Load the FAISS index and metadata if they exist, else initialize new."""
        if os.path.exists(self.index_path) and os.path.exists(self.metadata_path):
            self.index = faiss.read_index(self.index_path)
            with open(self.metadata_path, 'r', encoding='utf-8') as f:
                self.metadata = json.load(f)
        else:
            self.index = faiss.IndexFlatL2(self.dimension)
            self.metadata = []

    def _save(self) -> None:
        """Save the FAISS index and metadata to disk."""
        os.makedirs(os.path.dirname(self.index_path), exist_ok=True)
        faiss.write_index(self.index, self.index_path)
        with open(self.metadata_path, 'w', encoding='utf-8') as f:
            json.dump(self.metadata, f, indent=2)

    def add_texts(self, texts: List[str], metadatas: List[Dict[str, Any]]) -> None:
        """Add new texts and their corresponding metadata to the index."""
        if not texts:
            return
            
        embeddings = get_embeddings(texts)
        self.index.add(embeddings)
        self.metadata.extend(metadatas)
        self._save()

    def search(self, query: str, k: int = 5) -> List[Dict[str, Any]]:
        """Search the FAISS index for the most similar items to the query."""
        if not self.metadata or self.index.ntotal == 0:
            return []
            
        try:
            query_emb = get_embeddings([query])
            distances, indices = self.index.search(query_emb, k)
            
            results = []
            for j, idx in enumerate(indices[0]):
                if idx != -1 and idx < len(self.metadata):
                    res = self.metadata[idx].copy()
                    res['distance'] = float(distances[0][j])
                    results.append(res)
            return results
        except Exception as e:
            print(f"Search error: {e}")
            return []

def extract_searchable_texts(parsed_data: List[Dict[str, Any]]) -> Tuple[List[str], List[Dict[str, Any]]]:
    """Extract searchable strings and their metadata from the parsed structure."""
    texts = []
    metadatas = []
    
    for module in parsed_data:
        mod_name = module.get("module", "")
        file_path = module.get("path", "")
        
        for func in module.get("functions", []):
            func_name = func.get("name", "")
            doc = func.get("docstring", "")
            texts.append(f"Function {func_name} in {mod_name}. {doc}")
            metadatas.append({
                "type": "function",
                "name": func_name,
                "module": mod_name,
                "description": doc,
                "source": file_path
            })
            
        for cls in module.get("classes", []):
            cls_name = cls.get("name", "")
            doc = cls.get("docstring", "")
            texts.append(f"Class {cls_name} in {mod_name}. {doc}")
            metadatas.append({
                "type": "class",
                "name": cls_name,
                "module": mod_name,
                "description": doc,
                "source": file_path
            })
            
            for method in cls.get("methods", []):
                method_name = method.get("name", "")
                mdoc = method.get("docstring", "")
                texts.append(f"Method {method_name} of class {cls_name} in {mod_name}. {mdoc}")
                metadatas.append({
                    "type": "method",
                    "name": f"{cls_name}.{method_name}",
                    "module": mod_name,
                    "description": mdoc,
                    "source": file_path
                })
                
    return texts, metadatas
