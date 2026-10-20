def execute(node_data, state):
    # This node implements custom middleware configuration.
    # It allows defining custom hooks like before_agent, before_model, after_model, after_agent,
    # as well as wrap_model_call and wrap_tool_call.
    
    config = node_data.get("config", {})
    middleware_classes = config.get("middleware_classes", [])
    
    return {
        "mda_component": "custom_middleware",
        "middleware_classes": middleware_classes,
        "status": "configured"
    }
