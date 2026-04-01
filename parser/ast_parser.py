import ast
import os
import json
from typing import List, Dict, Any, Optional

def parse_file(filepath: str) -> Optional[Dict[str, Any]]:
    """Parse a single Python file using AST and extract its structure."""
    with open(filepath, "r", encoding="utf-8") as f:
        try:
            file_content = f.read()
            tree = ast.parse(file_content, filename=filepath)
        except Exception as e:
            print(f"Error parsing {filepath}: {e}")
            return None

    module_info = {
        "module": os.path.basename(filepath),
        "path": filepath,
        "functions": [],
        "classes": []
    }

    for node in tree.body:
        if isinstance(node, ast.FunctionDef):
            module_info["functions"].append({
                "name": node.name,
                "docstring": ast.get_docstring(node) or "",
                "args": [arg.arg for arg in node.args.args]
            })
        elif isinstance(node, ast.ClassDef):
            class_info = {
                "name": node.name,
                "docstring": ast.get_docstring(node) or "",
                "methods": []
            }
            for class_node in node.body:
                if isinstance(class_node, ast.FunctionDef):
                    class_info["methods"].append({
                        "name": class_node.name,
                        "docstring": ast.get_docstring(class_node) or "",
                        "args": [arg.arg for arg in class_node.args.args]
                    })
            module_info["classes"].append(class_info)
    
    return module_info

def parse_codebase(source_dir: str, output_file: Optional[str] = None) -> List[Dict[str, Any]]:
    """Traverse the given directory, parse all Python files, and accumulate structured data."""
    parsed_data = []
    for root, _, files in os.walk(source_dir):
        # Ignore common virtual envs or build dirs
        if any(ignore in root for ignore in ['.git', '__pycache__', 'venv', 'env', '.venv']):
            continue
            
        for file in files:
            if file.endswith(".py"):
                filepath = os.path.join(root, file)
                info = parse_file(filepath)
                if info and (info["functions"] or info["classes"]): # keep only non-empty ones
                    parsed_data.append(info)
                    
    if output_file:
        os.makedirs(os.path.dirname(output_file), exist_ok=True)
        with open(output_file, "w", encoding="utf-8") as f:
            json.dump(parsed_data, f, indent=2)
            
    return parsed_data
