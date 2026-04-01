import os
from typing import List
import numpy as np

try:
    from openai import OpenAI
    HAS_OPENAI = True
except ImportError:
    HAS_OPENAI = False

def get_embeddings(texts: List[str]) -> np.ndarray:
    """Generate text embeddings using OpenAI API."""
    if not HAS_OPENAI or not os.environ.get("OPENAI_API_KEY"):
        raise ValueError("OpenAI API key missing. Embeddings currently require OpenAI.")
        
    client = OpenAI()
    # Using text-embedding-3-small as default for cost and speed
    response = client.embeddings.create(input=texts, model="text-embedding-3-small")
    embeddings = [res.embedding for res in response.data]
    return np.array(embeddings, dtype='float32')
