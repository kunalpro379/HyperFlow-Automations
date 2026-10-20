"""
LangGraph Parallelization executor.
Executes multiple subtasks / LLM calls concurrently and aggregates their outputs.
Equivalent to LangGraph's parallel StateGraph branches.
"""
import concurrent.futures
import json
from ..llm_helper import call_llm

def execute(data: dict) -> dict:
    topic = data.get("topic", "") or data.get("input", "") or data.get("prompt", "")
    input_context = data.get("inputContext", {})
    
    # Resolve dynamic input
    if isinstance(topic, str) and topic.startswith("[") and topic.endswith("]"):
        val = input_context.get(topic[1:-1], topic)
        topic = val if isinstance(val, str) else json.dumps(val)

    if not topic and input_context:
        first_val = next(iter(input_context.values()))
        topic = first_val if isinstance(first_val, str) else json.dumps(first_val)

    # Branches definition: list of tasks or dictionary of branch_name -> prompt_template
    branches_raw = data.get("branches")
    branches = []
    if isinstance(branches_raw, list):
        branches = branches_raw
    elif isinstance(branches_raw, str) and branches_raw.strip().startswith("["):
        try:
            branches = json.loads(branches_raw)
        except Exception:
            branches = []

    if not branches:
        # Check custom inputs branch1, branch2, branch3 or use default tri-branch
        b1 = data.get("branch1", "Write a short humorous joke about: {topic}")
        b2 = data.get("branch2", "Write a concise story about: {topic}")
        b3 = data.get("branch3", "Write a creative poem about: {topic}")
        branches = [
            {"id": "branch_1", "name": "Joke", "prompt": b1},
            {"id": "branch_2", "name": "Story", "prompt": b2},
            {"id": "branch_3", "name": "Poem", "prompt": b3}
        ]

    aggregation_method = data.get("aggregationMethod", "template")  # template | llm_synthesize | json_merge
    aggregator_template = data.get("aggregatorTemplate", "Here is the combined output:\n\n{all_outputs}")
    system_prompt = data.get("systemPrompt", "You are an intelligent parallel agent worker.")

    def run_branch(branch_info):
        b_id = branch_info.get("id", "branch")
        b_name = branch_info.get("name", b_id)
        b_prompt = branch_info.get("prompt", "{topic}").replace("{topic}", str(topic))
        
        for k, v in input_context.items():
            b_prompt = b_prompt.replace(f"{{{k}}}", str(v))
            
        res = call_llm(b_prompt, system_prompt=system_prompt, data=data)
        return b_id, b_name, res

    try:
        branch_results = {}
        rendered_texts = []
        with concurrent.futures.ThreadPoolExecutor(max_workers=min(len(branches), 8)) as executor:
            futures = [executor.submit(run_branch, b) for b in branches]
            for f in concurrent.futures.as_completed(futures):
                b_id, b_name, res = f.result()
                branch_results[b_id] = res
                rendered_texts.append(f"### {b_name.upper()}\n{res}")

        # Aggregation
        if aggregation_method == "json_merge":
            combined = branch_results
        elif aggregation_method == "llm_synthesize":
            synth_prompt = (
                f"Topic: {topic}\n\nHere are the parallel outputs from sub-agents:\n\n"
                + "\n\n".join(rendered_texts)
                + "\n\nSynthesize these outputs into a single coherent, comprehensive final report."
            )
            combined = call_llm(synth_prompt, system_prompt="You are a master synthesis and summarization agent.", data=data)
        else: # template
            formatted = "\n\n".join(rendered_texts)
            combined = aggregator_template.replace("{all_outputs}", formatted).replace("{topic}", str(topic))
            for b_id, val in branch_results.items():
                combined = combined.replace(f"{{{b_id}}}", str(val))

        return {
            "success": True,
            "output": {
                "combined_output": combined,
                "branch_count": len(branches),
                "branches": branch_results
            }
        }
    except Exception as e:
        return {"error": f"Parallel Execution failed: {str(e)}"}
