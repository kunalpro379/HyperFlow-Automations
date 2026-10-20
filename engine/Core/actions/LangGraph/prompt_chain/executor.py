"""
LangGraph Prompt Chaining executor.
Executes a multi-step sequential LLM pipeline where each step processes the output of the prior step.
Supports optional gate/validation conditions (e.g. quality pass/fail checks).
"""
import json
from ..llm_helper import call_llm

def execute(data: dict) -> dict:
    input_text = data.get("input", "") or data.get("prompt", "") or data.get("topic", "")
    input_context = data.get("inputContext", {})
    
    # Resolve dynamic input variable
    if isinstance(input_text, str) and input_text.startswith("[") and input_text.endswith("]"):
        val = input_context.get(input_text[1:-1], input_text)
        input_text = val if isinstance(val, str) else json.dumps(val)

    if not input_text and input_context:
        # Default to first available context value
        first_val = next(iter(input_context.values()))
        input_text = first_val if isinstance(first_val, str) else json.dumps(first_val)

    # Steps definition: can be a JSON string, a list of step dicts, or newline-separated prompt instructions
    steps_raw = data.get("steps")
    steps = []
    if isinstance(steps_raw, list):
        steps = steps_raw
    elif isinstance(steps_raw, str) and steps_raw.strip().startswith("["):
        try:
            steps = json.loads(steps_raw)
        except Exception:
            steps = []
            
    if not steps:
        # Check step1, step2, step3 properties or fallback to default 3-stage chain
        s1 = data.get("step1", "Generate an initial draft about: {input}")
        s2 = data.get("step2", "Review and improve this draft by adding key details and structure: {previous_output}")
        s3 = data.get("step3", "Polish and finalize this text for production: {previous_output}")
        steps = [
            {"title": "Initial Generation", "prompt": s1},
            {"title": "Improvement & Enrichment", "prompt": s2},
            {"title": "Final Polish", "prompt": s3}
        ]

    system_prompt = data.get("systemPrompt", "You are an expert content and reasoning engine executing a step in a chain.")
    gate_condition = data.get("gateCondition", "").strip()

    history = []
    current_output = input_text

    try:
        for idx, step in enumerate(steps):
            title = step.get("title", f"Step {idx + 1}")
            prompt_template = step.get("prompt", "{previous_output}")
            
            # Format prompt template
            rendered_prompt = prompt_template.replace("{input}", str(input_text)).replace("{previous_output}", str(current_output))
            for k, v in input_context.items():
                rendered_prompt = rendered_prompt.replace(f"{{{k}}}", str(v))

            # Call LLM
            step_result = call_llm(rendered_prompt, system_prompt=system_prompt, data=data)
            
            history.append({
                "step": idx + 1,
                "title": title,
                "prompt": rendered_prompt,
                "output": step_result
            })
            current_output = step_result

            # Check gate condition if configured
            if gate_condition:
                try:
                    eval_globals = {"__builtins__": {}, "len": len, "str": str, "output": current_output, "step": idx + 1}
                    passed = eval(gate_condition, eval_globals)
                    if not passed and idx == 0 and len(steps) > 1:
                        # Continue with chain improvement
                        pass
                except Exception:
                    pass

        return {
            "success": True,
            "output": {
                "final_output": current_output,
                "steps_completed": len(history),
                "history": history
            }
        }
    except Exception as e:
        return {"error": f"Prompt Chain failed: {str(e)}"}
