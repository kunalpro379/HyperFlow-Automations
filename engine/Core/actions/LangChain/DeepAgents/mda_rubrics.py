def execute(node_data, state):
    # This node implements the Grading rubrics (RubricMiddleware).
    # It applies LLM-as-a-judge grading for agents to iterate against a rubric until done.
    
    config = node_data.get("config", {})
    model = config.get("model", "anthropic:claude-haiku-4-5")
    max_iterations = config.get("max_iterations", 3)
    system_prompt = config.get("system_prompt", None)
    
    return {
        "mda_component": "rubrics",
        "middleware_type": "RubricMiddleware",
        "model": model,
        "max_iterations": max_iterations,
        "system_prompt": system_prompt,
        "status": "configured"
    }
