"""
LangGraph Mermaid Visualizer & Exporter Executor.
Converts any graph topology / workflow definition into Mermaid.js format,
compatible with LangGraph's get_graph().draw_mermaid() and draw_mermaid_png().
"""
from typing import Any, Dict, List, Optional


def execute(node_data: Dict[str, Any]) -> Dict[str, Any]:
    try:
        # Accepts either nodes/edges from workflow or from node_data
        nodes = node_data.get("nodes", [])
        edges = node_data.get("edges", [])
        curve_style = node_data.get("curve_style", "linear")  # 'linear' | 'basis' | 'stepBefore'
        title = node_data.get("title", "LangGraph Workflow")

        mermaid_lines = [
            f"%%{{init: {{'flowchart': {{'curve': '{curve_style}'}}}}}}%%",
            "graph TD;",
            "  START([__start__]):::first",
            "  END([__end__]):::last"
        ]

        node_ids = set()
        for n in nodes:
            nid = n.get("id") or n.get("name")
            if not nid:
                continue
            nid_clean = str(nid).replace("-", "_").replace(" ", "_")
            label = n.get("label") or n.get("name") or nid
            node_ids.add(nid_clean)
            mermaid_lines.append(f"  {nid_clean}[\"{label}\"]")

        # Add edges
        for e in edges:
            source = str(e.get("source", "")).replace("-", "_").replace(" ", "_")
            target = str(e.get("target", "")).replace("-", "_").replace(" ", "_")
            label = e.get("label") or e.get("condition")
            edge_syntax = f" -->|\"{label}\"| " if label else " --> "
            if source and target:
                mermaid_lines.append(f"  {source}{edge_syntax}{target}")

        # Add default styles
        mermaid_lines.extend([
            "  classDef default fill:#1e1e2f,stroke:#6366f1,stroke-width:2px,color:#fff;",
            "  classDef first fill:#10b981,stroke:#059669,stroke-width:2px,color:#fff;",
            "  classDef last fill:#ef4444,stroke:#dc2626,stroke-width:2px,color:#fff;"
        ])

        mermaid_code = "\n".join(mermaid_lines)

        return {
            "success": True,
            "title": title,
            "mermaid_code": mermaid_code,
            "nodes_count": len(nodes),
            "edges_count": len(edges),
            "output": {
                "diagram": mermaid_code,
                "preview_url": f"https://mermaid.ink/svg/{mermaid_code}"  # Quick mermaid rendering endpoint
            }
        }
    except Exception as e:
        return {"error": f"Mermaid graph generator failed: {str(e)}"}
