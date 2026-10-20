"""
LangGraph Orchestrator-Worker executor.
1. Orchestrator LLM breaks a large topic/task into subtasks / sections.
2. Workers execute each section in parallel (Send API pattern).
3. Synthesizer LLM combines all completed worker outputs into a cohesive final result.
"""
import concurrent.futures
import json
import re
from ..llm_helper import call_llm

def execute(data: dict) -> dict:
    topic = data.get("topic", "") or data.get("task", "") or data.get("prompt", "")
    input_context = data.get("inputContext", {})

    # Resolve dynamic input
    if isinstance(topic, str) and topic.startswith("[") and topic.endswith("]"):
        val = input_context.get(topic[1:-1], topic)
        topic = val if isinstance(val, str) else json.dumps(val)

    if not topic and input_context:
        first_val = next(iter(input_context.values()))
        topic = first_val if isinstance(first_val, str) else json.dumps(first_val)

    if not topic:
        return {"error": "Topic/task is required for the Orchestrator-Worker node."}

    max_sections = int(data.get("maxSections", 4))
    
    # ── Phase 1: Orchestrator Planning ──────────────────────────────────────────
    planner_prompt = (
        f"You are a master planning orchestrator. Break down the following topic into 2 to {max_sections} "
        f"clear, distinct sub-sections or subtasks for independent workers.\n\n"
        f"Topic: {topic}\n\n"
        f"Respond ONLY with a valid JSON array of objects, where each object has:\n"
        f'- "name": short section title\n'
        f'- "description": concise description of what the worker should cover\n'
        f"Example: [{{\"name\": \"Overview\", \"description\": \"Key background and scope\"}}]"
    )

    try:
        plan_raw = call_llm(planner_prompt, system_prompt="You are a strategic planning agent.", data=data)
        
        # Extract JSON array from LLM response
        match = re.search(r'\[.*\]', plan_raw, re.DOTALL)
        if match:
            sections = json.loads(match.group(0))
        else:
            sections = [
                {"name": "Analysis", "description": f"Detailed analysis of {topic}"},
                {"name": "Recommendations", "description": f"Key recommendations and conclusions for {topic}"}
            ]
            
        # ── Phase 2: Worker Execution in Parallel ─────────────────────────────
        def run_worker(section):
            name = section.get("name", "Section")
            desc = section.get("description", "")
            worker_prompt = (
                f"Topic: {topic}\n"
                f"Your Assigned Section: {name}\n"
                f"Instructions: {desc}\n\n"
                f"Write a thorough, high-quality, professional markdown section covering your assigned part. "
                f"Do not include preamble."
            )
            worker_out = call_llm(worker_prompt, system_prompt="You are a specialized worker agent.", data=data)
            return name, worker_out

        completed_sections = {}
        with concurrent.futures.ThreadPoolExecutor(max_workers=min(len(sections), 8)) as executor:
            futures = [executor.submit(run_worker, s) for s in sections]
            for f in concurrent.futures.as_completed(futures):
                s_name, s_out = f.result()
                completed_sections[s_name] = s_out

        # ── Phase 3: Synthesizer ──────────────────────────────────────────────
        all_sections_text = "\n\n---\n\n".join([
            f"## {s_name}\n\n{content}" for s_name, content in completed_sections.items()
        ])

        synthesizer_prompt = (
            f"Topic: {topic}\n\n"
            f"Here are the completed sections prepared by your workers:\n\n"
            f"{all_sections_text}\n\n"
            f"Synthesize these sections into a cohesive, structured, comprehensive final report. "
            f"Ensure seamless transitions and eliminate redundant points."
        )

        final_report = call_llm(synthesizer_prompt, system_prompt="You are a master executive editor.", data=data)

        return {
            "success": True,
            "output": {
                "final_report": final_report,
                "sections_planned": len(sections),
                "sections": list(completed_sections.keys()),
                "worker_outputs": completed_sections
            }
        }

    except Exception as e:
        return {"error": f"Orchestrator-Worker execution failed: {str(e)}"}
