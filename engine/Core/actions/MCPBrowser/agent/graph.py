import json
import logging
from typing import Dict, Any, List
from langgraph.graph import StateGraph, END
from langchain_core.messages import HumanMessage, AIMessage, ToolMessage

from .state import AgentState

logger = logging.getLogger("MCPBrowserGraph")

def create_browser_agent_graph(llm, mcp_client, openai_tools, max_steps: int = 15):
    """
    Builds a LangGraph StateGraph that acts as an autonomous browser agent.
    """
    
    # Bind the tools to the LLM so it knows what it can call
    bound_llm = llm.bind_tools(openai_tools)

    async def model_node(state: AgentState):
        logger.info(f"[Agent] Thinking... (Messages: {len(state['messages'])})")
        # Call the LLM with the current message history
        response = await bound_llm.ainvoke(state["messages"])
        return {"messages": [response]}

    async def tool_node(state: AgentState):
        last_message = state["messages"][-1]
        tool_outputs = []
        
        for tool_call in last_message.tool_calls:
            name = tool_call["name"]
            args = tool_call["args"]
            tool_call_id = tool_call["id"]
            
            logger.info(f"[Tool] Executing: {name} with args: {args}")
            
            try:
                # Execute tool using MCP client
                result = await mcp_client.call_tool(name, args)
                res_str = json.dumps(result)
            except Exception as e:
                logger.error(f"[Tool Error] {str(e)}")
                res_str = f"Error executing tool {name}: {str(e)}"
                
            tool_outputs.append(
                ToolMessage(content=res_str, name=name, tool_call_id=tool_call_id)
            )
            
        return {"messages": tool_outputs}

    def should_continue(state: AgentState) -> str:
        messages = state["messages"]
        last_message = messages[-1]
        
        # If there are tool calls, go to the tool node
        if hasattr(last_message, "tool_calls") and last_message.tool_calls:
            return "tools"
        # Otherwise, the agent has finished its task
        return "end"

    workflow = StateGraph(AgentState)
    
    workflow.add_node("agent", model_node)
    workflow.add_node("tools", tool_node)
    
    workflow.set_entry_point("agent")
    
    workflow.add_conditional_edges(
        "agent",
        should_continue,
        {
            "tools": "tools",
            "end": END
        }
    )
    
    workflow.add_edge("tools", "agent")
    
    return workflow.compile()
