import os
import json
from typing import List, Dict, Any

def generate_markdown_docs(parsed_data: List[Dict[str, Any]], output_dir: str) -> None:
    """Generate clean Markdown documentation from parsed codebase JSON."""
    os.makedirs(output_dir, exist_ok=True)
    
    for module in parsed_data:
        module_name = module.get("module", "UnknownModule")
        safe_name = module_name.replace(".py", "")
        if not safe_name:
            continue
            
        md_filename = f"{safe_name}.md"
        output_path = os.path.join(output_dir, md_filename)
        
        with open(output_path, "w", encoding="utf-8") as f:
            f.write(f"# {module_name}\n\n")
            f.write(f"> Source: `{module.get('path', 'Unknown path')}`\n\n")
            
            if module.get("functions"):
                f.write("## Functions\n\n")
                for func in module["functions"]:
                    f.write(f"### {func['name']}\n")
                    args_str = ", ".join(func.get("args", []))
                    f.write(f"- **Signature**: `{func['name']}({args_str})`\n")
                    
                    docstring = func.get("docstring", "").strip()
                    if docstring:
                        f.write(f"- **Description**: {docstring}\n")
                    else:
                        f.write("- **Description**: *(No description available)*\n")
                    f.write("\n")
            
            if module.get("classes"):
                f.write("## Classes\n\n")
                for cls in module["classes"]:
                    f.write(f"### {cls['name']}\n")
                    
                    docstring = cls.get("docstring", "").strip()
                    if docstring:
                        f.write(f"- **Description**: {docstring}\n")
                    else:
                        f.write("- **Description**: *(No description available)*\n")
                    
                    if cls.get("methods"):
                        f.write("\n#### Methods\n\n")
                        for method in cls["methods"]:
                            args_str = ", ".join(method.get("args", []))
                            f.write(f"- **`{method['name']}({args_str})`**\n")
                            method_doc = method.get("docstring", "").strip()
                            if method_doc:
                                f.write(f"  - {method_doc}\n")
                                
                    f.write("\n")
