import os
from typing import List, Dict, Any
import logging

try:
    from openai import OpenAI
    HAS_OPENAI = True
except ImportError:
    HAS_OPENAI = False

logger = logging.getLogger(__name__)

def enhance_docstring(entity_name: str, entity_type: str, existing_docstring: str, args: Any) -> str:
    """Uses LLM to enhance the docstring and add explanations."""
    api_key = os.environ.get("OPENAI_API_KEY")
    
    if not HAS_OPENAI or not api_key:
        logger.warning("OpenAI API key missing or package not installed. Skipping enhancement.")
        return existing_docstring

    client = OpenAI(api_key=api_key)
    args_str = ", ".join(args) if isinstance(args, list) else str(args)
    prompt = f"""Explain this Python {entity_type} for developers in a concise way.
Name: {entity_name}
Args: {args_str}
Existing docstring: {existing_docstring}

Enhance the docstring by providing:
1. A simple explanation
2. Input/output details (if applicable)
3. Example usage (if applicable)

Keep outputs short, clean, and non-generic. Use markdown formatting. Do not output anything other than the docstring content itself.
"""
    try:
        response = client.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=[{"role": "user", "content": prompt}],
            max_tokens=250,
            temperature=0.3
        )
        return response.choices[0].message.content.strip()
    except Exception as e:
        logger.error(f"Error enhancing docstring for {entity_name}: {e}")
        return existing_docstring

def enhance_parsed_data(parsed_data: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Enhance all functions, classes, and methods docstrings in the parsed data structure."""
    if not os.environ.get("OPENAI_API_KEY"):
        return parsed_data
        
    for module in parsed_data:
        if "functions" in module:
            for func in module["functions"]:
                func["docstring"] = enhance_docstring(
                    func["name"], "function", func.get("docstring", ""), func.get("args", [])
                )
        if "classes" in module:
            for cls in module["classes"]:
                cls["docstring"] = enhance_docstring(
                    cls["name"], "class", cls.get("docstring", ""), []
                )
                if "methods" in cls:
                    for method in cls["methods"]:
                        method["docstring"] = enhance_docstring(
                            method["name"], "method", method.get("docstring", ""), method.get("args", [])
                        )
    return parsed_data
