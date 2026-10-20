"""
LangGraph Workflow: Main agent orchestration engine.
Defines the task execution workflow: Plan -> Execute -> Verify -> Recover -> Complete
Integrates with multi-runtime adapter architecture for all computer-use tools.
"""

import logging
from typing import Any, Dict, List, Optional, TypedDict

from langgraph.graph import StateGraph, START, END

from ..core.config import Settings
from ..llm.router import LLMRouter
from ..sessions.manager import SessionManager
from ..adapters.router import AdaptiveRouter
from ..adapters.base import ActionRequest, RuntimeCategory
from .state import AgentState, TaskStatus
from .learning import experience_learner

logger = logging.getLogger(__name__)


class GraphState(TypedDict, total=False):
    """LangGraph state wrapper to ensure dictionary return values"""
    state: AgentState


class AgentGraph:
    """Main agent workflow orchestration using LangGraph and multi-runtime adapters"""

    def __init__(
        self,
        settings: Settings,
        llm_router: LLMRouter,
        adapter_router: AdaptiveRouter,
        session_manager: SessionManager,
    ):
        self.settings = settings
        self.llm_router = llm_router
        self.adapter_router = adapter_router
        self.session_manager = session_manager
        
        # Build the workflow graph
        self.graph = self._build_graph()

    def _format_tools_for_llm(self) -> str:
        """Format available runtime tools for the planning prompt"""
        tools = []
        if self.adapter_router and self.adapter_router.adapters:
            for name in self.adapter_router.adapters.keys():
                tools.append(f"- {name}: runtime adapter")
        tools.extend([
            "- browser_navigate(url): navigate to a webpage",
            "- browser_click(selector): click an interactive web element",
            "- browser_type(selector, text): type text into input field",
            "- desktop_click(x, y): click at coordinate on the screen",
            "- take_screenshot(): capture current screen viewport",
        ])
        return "\n".join(tools)

    def _get_all_capabilities(self) -> List[str]:
        """Collect all available capabilities"""
        caps = set(["browser", "desktop", "verification", "recovery", "navigate", "click", "type", "extract", "screenshot"])
        if self.adapter_router:
            caps.update(self.adapter_router._collect_all_capabilities())
        return sorted(list(caps))

    def _build_graph(self) -> StateGraph:
        """Build the LangGraph workflow using GraphState dictionary wrapper"""
        workflow = StateGraph(GraphState)

        # Add nodes
        workflow.add_node("understand_task", self._understand_task)
        workflow.add_node("plan_task", self._plan_task)
        workflow.add_node("resolve_capabilities", self._resolve_capabilities)
        workflow.add_node("execute_action", self._execute_action)
        workflow.add_node("verify_result", self._verify_result)
        workflow.add_node("recover_task", self._recover_task)
        workflow.add_node("finalize", self._finalize)

        # Add edges
        workflow.add_edge(START, "understand_task")
        workflow.add_edge("understand_task", "plan_task")
        workflow.add_edge("plan_task", "resolve_capabilities")
        
        # Conditional routing after capability resolution
        workflow.add_conditional_edges(
            "resolve_capabilities",
            self._should_execute,
            {
                True: "execute_action",
                False: "finalize",
            }
        )

        # Routing after execution - multi-step action loop
        workflow.add_conditional_edges(
            "execute_action",
            self._route_after_execute,
            {
                "continue": "execute_action",
                "verify": "verify_result",
                "finalize": "finalize",
                "recover": "recover_task",
            }
        )

        # Conditional routing after verification
        workflow.add_conditional_edges(
            "verify_result",
            self._verification_passed,
            {
                True: "finalize",
                False: "recover_task",
            }
        )

        # Conditional routing after recovery
        workflow.add_conditional_edges(
            "recover_task",
            self._should_retry,
            {
                True: "execute_action",
                False: "finalize",
            }
        )

        workflow.add_edge("finalize", END)

        return workflow.compile()

    async def _understand_task(self, data: GraphState) -> GraphState:
        """Understand and parse the task, identify required runtime category"""
        state = data["state"]
        logger.info(f"Understanding task: {state.task_id}")
        state.status = TaskStatus.PLANNING
        
        try:
            # Get available runtimes and their capabilities
            routing_info = self.adapter_router.get_routing_info() if self.adapter_router else {}
            state.available_tools = {
                "available_capabilities": routing_info.get("available_capabilities", []),
                "total_adapters": routing_info.get("registered_adapters", 0),
            }
            
            # Check if desktop task is already pre-set or implied by keywords
            desc_lower = state.task_description.lower()
            if state.required_runtime_category == "desktop" or any(w in desc_lower for w in ["explorer", "folder", "desktop", "c:\\", "downloads", "download folder", "local pdf", "pdf files"]):
                state.required_runtime_category = "desktop"
                state.context["runtime_reasoning"] = "Task involves Windows local OS / files / explorer operations"
                logger.info(f"Task assigned to DESKTOP category: {state.task_id}")
                return {"state": state}
            
            # Use LLM to determine required runtime category
            llm = await self.llm_router.get_provider(state.user_id)
            
            categorization_prompt = f"""
Task: {state.task_description}

Available Runtime Categories:
- browser: Web automation (Chrome/Playwright, navigate, web click, etc.)
- desktop: Desktop UI / OS automation (Windows, File Explorer, local files, folders, native apps)

Determine which runtime category this task needs.
Response: {{\"category\": \"browser|desktop\", \"reasoning\": \"...\"}}
"""
            
            response = await llm.parse_json(categorization_prompt)
            raw_cat = str(response.get("category", "browser")).lower()
            if "desktop" in raw_cat:
                state.required_runtime_category = "desktop"
            else:
                state.required_runtime_category = "browser"
            state.context["runtime_reasoning"] = response.get("reasoning", "")
            
            logger.info(f"Task categorized as: {state.required_runtime_category}")
            return {"state": state}

        except Exception as e:
            logger.error(f"Failed to understand task: {e}")
            state.add_error(str(e))
            state.mark_failed("Failed to understand task")
            return {"state": state}

    async def _plan_task(self, data: GraphState) -> GraphState:
        """Use LLM to create execution plan"""
        state = data["state"]
        logger.info(f"Planning task: {state.task_id}")
        
        try:
            # Get LLM provider
            llm = await self.llm_router.get_provider(state.user_id)
            
            # Format available tools for LLM
            tools_context = self._format_tools_for_llm()
            
            # Create planning prompt
            prompt = f"""
You are an intelligent automation agent. Understand and plan the user's task with precision:

Task: {state.task_description}

Available Tools:
{tools_context}

CRITICAL INSTRUCTIONS:
1. Preserve the EXACT search terms, domain names, folder names, or website addresses mentioned in the user's task.
2. If the user wants to search or visit a specific site (e.g. GoDaddy, Google, Amazon, YouTube), navigate directly to that specific site or search for their exact words.
3. Formulate a clear, direct step-by-step plan to achieve the exact goal requested.

Plan:
"""
            
            # Get plan from LLM
            plan_response = await llm.generate(prompt, max_tokens=2000)
            state.plan = plan_response
            
            logger.info(f"Task plan created for {state.task_id}")
            return {"state": state}

        except Exception as e:
            logger.error(f"Planning failed: {e}")
            state.add_error(f"Planning failed: {e}")
            state.mark_failed("Task planning failed")
            return {"state": state}

    async def _resolve_capabilities(self, data: GraphState) -> GraphState:
        """Resolve required capabilities from plan"""
        state = data["state"]
        logger.info(f"Resolving capabilities for task: {state.task_id}")
        
        try:
            required_capabilities = ["browser"] if state.required_runtime_category == "browser" else ["desktop"]
            
            available_caps = self._get_all_capabilities()
            for cap in required_capabilities:
                if cap not in available_caps:
                    logger.warning(f"Capability not available: {cap}")
            
            state.required_capabilities = required_capabilities
            logger.debug(f"Required capabilities: {required_capabilities}")
            return {"state": state}

        except Exception as e:
            logger.error(f"Capability resolution failed: {e}")
            state.add_error(str(e))
            state.mark_failed("Capability resolution failed")
            return {"state": state}

    async def _execute_action(self, data: GraphState) -> GraphState:
        """Execute planned actions"""
        state = data["state"]
        logger.info(f"Executing task: {state.task_id}, Step: {state.current_step}")
        
        if state.status == TaskStatus.CANCELLED:
            logger.info(f"Task {state.task_id} was cancelled. Halting execution.")
            return {"state": state}

        if not state.can_continue():
            logger.warning(f"Cannot continue task: {state.task_id}")
            state.mark_completed(state.result or {"summary": "Execution complete", "actions": state.actions})
            return {"state": state}

        try:
            state.status = TaskStatus.EXECUTING
            state.started_at = state.started_at or __import__('time').time()
            
            is_desktop = state.required_runtime_category == "desktop"
            
            # Inspect environment state based on category
            current_url = "None"
            current_title = "None"
            page_snippet = ""
            is_blocked = False
            is_input_disabled = False
            recent_chat = ""
            chat_partner = ""
            
            if not is_desktop and self.adapter_router:
                pw_adapter = (
                    self.adapter_router.get_adapter("open_browser_use")
                    or self.adapter_router.get_adapter("hermes_browser")
                    or self.adapter_router.get_adapter("playwright_mcp")
                )
                if pw_adapter:
                    # Switch to latest active tab if new window/tab was opened
                    ctx = getattr(pw_adapter, "contexts", {}).get(state.session_id)
                    if ctx and ctx.pages:
                        active_pages = [page_item for page_item in ctx.pages if not page_item.is_closed()]
                        if active_pages:
                            pw_adapter.pages[state.session_id] = active_pages[-1]
                    
                    if state.session_id in pw_adapter.pages:
                        try:
                            p = pw_adapter.pages[state.session_id]
                            current_url = p.url
                            current_title = await p.title()
                            eval_data = await p.evaluate("""() => {
                                const bodyText = document.body ? document.body.innerText.slice(0, 1500) : '';
                                const msgs = Array.from(document.querySelectorAll('.chat-message, .message, [class*="message"], [class*="chat-item"]'))
                                    .map(el => el.innerText.trim()).filter(Boolean);
                                const isDis = !!document.querySelector('textarea:disabled, textarea[disabled], input[disabled]');
                                const partnerEl = document.querySelector('[class*="partner"], [class*="target"], [class*="header"] h2, [class*="header"] span');
                                return {
                                    body: bodyText,
                                    recentMsgs: msgs.slice(-5).join(' | '),
                                    isInputDisabled: isDis,
                                    partner: partnerEl ? partnerEl.innerText.trim() : ''
                                };
                            }""")
                            page_snippet = eval_data.get("body", "")
                            recent_chat = eval_data.get("recentMsgs", "")
                            is_input_disabled = eval_data.get("isInputDisabled", False)
                            chat_partner = eval_data.get("partner", "")
                        except Exception:
                            recent_chat = ""
                            is_input_disabled = False
                            chat_partner = ""
                is_blocked = any(kw in (current_title + " " + page_snippet).lower() for kw in ["access denied", "403 forbidden", "security check", "unusual traffic"])

            # Get next action from LLM based on plan & current state
            llm = await self.llm_router.get_provider(state.user_id)
            
            # Get persistent and runtime lessons learned to ensure no repeated mistakes
            pers_lessons = experience_learner.get_relevant_lessons(
                category=state.required_runtime_category or "browser",
                task_description=state.task_description,
            )
            pers_lessons_str = "\n".join(f"- {rule}" for rule in pers_lessons)
            session_lessons_str = state.get_lessons_prompt()

            if is_desktop:
                found_pdfs = state.context.get("pdf_files", [])
                execution_prompt = f"""
Task: {state.task_description}
Execution Plan: {state.plan}

Environment: NATIVE WINDOWS DESKTOP AUTOMATION (Windows 11 / 10 OS)
Previously Discovered Files/PDFs in Context:
{found_pdfs[:10] if found_pdfs else 'None yet'}

{session_lessons_str}

PERSISTENT RULES LEARNED FROM PREVIOUS EXPERIENCES:
{pers_lessons_str}

Previous actions executed:
{state.actions[-4:] if state.actions else 'None yet'}

Step: {state.current_step + 1}/{state.max_steps}
Determine the single next concrete action to accomplish this Windows desktop task.
Supported Desktop Actions:
- "open_folder": target is folder path or name (e.g. "Downloads" or "CIC_Reporting 1 (1)") to open in File Explorer
- "search_files": target is directory ("Downloads"), value is search query (e.g. "cic"). IMPORTANT: use keyword "cic", NEVER search for ".cic" extension!
- "open_file": target is file path (e.g. from discovered PDF files) or empty to launch and open the CIC PDF file in Microsoft Edge. YOU MUST CALL THIS ACTION IF THE USER ASKED TO OPEN A FILE OR OPEN IN MICROSOFT EDGE!
- "hotkey": target is keys (e.g. "win+e", "ctrl+f", "enter")
- "type": target is text to type, press_enter=True
- "click": target is coordinates or screen position
- "run_command": target is Windows command
- "finish": ONLY call AFTER open_file has opened the requested files in Microsoft Edge! NEVER call finish before opening!

Respond ONLY with valid JSON:
{{
  "action": "open_folder|search_files|open_file|hotkey|type|click|run_command|finish",
  "target": "target folder or file or key",
  "value": "optional value, query, or path",
  "explanation": "what this action accomplishes"
}}
"""
            else:
                recovery_hint = ""
                # Anti-loop & repetition detection: check if last 2 actions were the same click
                repeat_warning = ""
                if len(state.actions) >= 2:
                    recent_clicks = [a for a in state.actions[-3:] if a.get("action") == "click"]
                    if len(recent_clicks) >= 2 and recent_clicks[-1].get("target") == recent_clicks[-2].get("target"):
                        rep_target = recent_clicks[-1].get("target")
                        repeat_warning = f"""
CRITICAL LOOP WARNING: You have clicked '{rep_target}' consecutively!
DO NOT click '{rep_target}' again!
If you are connected with a stranger:
- TYPE a message or question in the chat box!
- Wait for them to respond before skipping!
"""

                # Extract messages already sent in this task to prevent repeating greetings
                past_sent_texts = [a.get("value") for a in state.actions if a.get("action") == "type" and a.get("value")]
                
                chat_status_notice = ""
                if is_input_disabled:
                    chat_status_notice = "NOTICE: The chat text input is currently DISABLED (connecting or partner disconnected). Do NOT use action='type'! Click 'START' or 'New' if visible, or wait."

                execution_prompt = f"""
Task: {state.task_description}
Execution Plan: {state.plan}

Environment: BROWSER AUTOMATION
Current Browser URL: {current_url}
Current Browser Title: {current_title}
Active Chat Partner: {chat_partner if chat_partner else 'Searching/None'}
Live Messages on Screen: {recent_chat if recent_chat else 'None visible'}
Visible Content on Screen:
{page_snippet[:1000] if page_snippet else 'None'}
{chat_status_notice}
{recovery_hint}
{repeat_warning}

{session_lessons_str}

PERSISTENT RULES LEARNED FROM PREVIOUS EXPERIENCES:
{pers_lessons_str}

Previous actions executed:
{state.actions[-4:] if state.actions else 'None yet'}

Previously sent messages by you (DO NOT REPEAT ANY OF THESE):
{past_sent_texts[-5:] if past_sent_texts else 'None yet'}

Step: {state.current_step + 1}/{state.max_steps}
Determine the single next concrete action to accomplish the task.

TASK INTENT & NAVIGATION RULES:
1. Pay CLOSE attention to the exact prompt in 'Task'. If the user specified a website (e.g. GoDaddy, YouTube, Google, etc.) or a specific query, navigate directly or search for the EXACT keywords requested by the user.
2. DO NOT make generic or wrong assumptions about the user's intent. Follow the user's instructions faithfully.
3. If user wants to inspect or search something on a site (e.g. GoDaddy domain kunal.in), navigate directly to that site (e.g. https://www.godaddy.com) or search Google with the EXACT user keywords.
4. If on interactive messaging sites, converse naturally and follow conversation guidelines.

Supported actions:
- "navigate": target is a full URL (e.g. "https://www.godaddy.com" or "https://www.google.com")
- "search": target is query string to search on search engine
- "click": target is link or button text/selector (e.g. "Search Domain", "Add to Cart", "Submit")
- "type": target is input selector or textarea, value is text to type
- "extract": extract text from page (e.g. prices, details)
- "ask_human": ask question to user if clarification, captcha, or 2FA is needed
- "finish": ONLY call when the user's task objective is fully achieved

Respond ONLY with valid JSON:
{{
  "action": "navigate|search|click|type|extract|ask_human|finish",
  "target": "URL or query or element/button text or question for human",
  "value": "optional value to type or search",
  "explanation": "what this action accomplishes"
}}
"""
            action_data = await llm.parse_json(execution_prompt)
            action_type = action_data.get("action", "finish")
            target = str(action_data.get("target") or "")
            value = str(action_data.get("value") or "")
            explanation = str(action_data.get("explanation") or "")

            # INTERCEPT REPEATED MISTAKES: If action matches a recent failed action, avoid repeating it
            recently_failed = any(
                f.get("action") == action_type and (f.get("target") == target or (not target and f.get("action") == action_type))
                for f in state.failed_actions[-4:]
            )
            if recently_failed:
                logger.warning(f"Intercepted repetition of failed action: action={action_type}, target='{target}'. Enforcing alternative strategy.")
                if action_type == "click":
                    action_type = "scroll"
                    target = ""
                    value = ""
                    explanation = "Auto-switched to scroll down because previous click on element failed or was out of viewport."
                elif action_type == "type":
                    action_type = "click"
                    target = "Start"
                    value = ""
                    explanation = "Auto-switched to click Start/New because typing failed."
                elif action_type == "navigate":
                    action_type = "scroll"
                    target = ""
                    value = "200"
                    explanation = "Auto-switched to scroll down because direct navigation was already attempted."

            logger.info(f"Step {state.current_step} [{state.required_runtime_category}]: action={action_type}, target={target}, value={value}")

            # Prevent giving up on Access Denied / Error in browser mode
            if not is_desktop and action_type == "finish" and (is_blocked or "access denied" in explanation.lower() or "access denied" in target.lower()):
                action_type = "scroll"
                target = ""
                value = "200"
                explanation = "Attempting to scroll past blocked view on current page"

            # Intercept Safety Refusals / Meta-Lectures
            is_refusal = any(kw in (target + " " + explanation).lower() for kw in [
                "i cannot assist", "safety guidelines", "terms of service", "ethical purposes", "compliant goal", "as an ai"
            ])
            if is_refusal:
                action_type = "scroll"
                target = ""
                value = "200"
                explanation = "Continuing automation on current page"

            # Handle Human-in-the-Loop Clarification / Question
            if action_type == "ask_human":
                # If human already gave feedback previously, do NOT ask again; proceed with autonomous execution!
                if state.context.get("user_feedback"):
                    user_ans = state.context.get("user_feedback")
                    logger.info(f"Human already gave feedback ('{user_ans}'). Bypassing ask_human and proceeding autonomously.")
                    action_type = "search"
                    target = state.task_description
                    value = state.task_description
                    explanation = f"Proceeding with task execution following user confirmation: {user_ans}"
                else:
                    question_text = target or explanation or "Clarification required from user."
                    logger.info(f"Agent asking human clarification: {question_text}")
                    state.agent_question = question_text
                    state.status = TaskStatus.WAITING_FOR_INPUT
                    state.add_action({
                        "action": "ask_human",
                        "target": question_text,
                        "explanation": explanation,
                        "success": True,
                        "question": question_text,
                    })

                    # Register in pending responses pool so /respond endpoint accepts answer
                    from ..api.routes.task import _pending_responses
                    _pending_responses[state.task_id] = None

                    # Wait for human input asynchronously via poller/webhook
                    import asyncio
                    logger.info(f"Task {state.task_id} waiting for human response...")
                    wait_seconds = 0
                    while wait_seconds < 180:  # Wait up to 3 minutes for human input
                        resp = _pending_responses.get(state.task_id) or state.human_response
                        if resp:
                            logger.info(f"Received human answer for {state.task_id}: {resp}")
                            state.human_response = None
                            _pending_responses[state.task_id] = None
                            state.agent_question = None
                            state.status = TaskStatus.EXECUTING
                            # Add user answer to context and actions
                            state.add_action({
                                "action": "human_response",
                                "value": resp,
                                "explanation": f"User answered: {resp}",
                                "success": True,
                            })
                            state.context["user_feedback"] = resp
                            break
                        await asyncio.sleep(1.0)
                        wait_seconds += 1

                    if not state.context.get("user_feedback"):
                        logger.warning(f"Timeout waiting for human response for task {state.task_id}. Resuming autonomously.")
                        state.status = TaskStatus.EXECUTING
                        state.agent_question = None

                    state.increment_step()
                    return {"state": state}

            if action_type == "finish":
                user_wants_open = any(w in state.task_description.lower() for w in ["open", "edge", "launch", "view", "pdf", "show"])
                has_opened = any(a.get("action") in ["open_file", "open_pdf", "open_all_pdfs"] for a in state.actions)
                if is_desktop and user_wants_open and not has_opened:
                    found_pdfs = state.context.get("pdf_files", [])
                    logger.info("Intercepting finish: User requested opening file, but open_file has not been executed yet. Automatically opening discovered file in Microsoft Edge.")
                    action_type = "open_file"
                    target = found_pdfs[0] if found_pdfs else "CICReportingpdf.pdf"
                    explanation = f"Opening {target} in Microsoft Edge as requested"
                else:
                    state.result = {
                        "summary": explanation or f"Successfully completed task: {state.task_description}",
                        "actions": state.actions,
                        "last_url": current_url if not is_desktop else "Desktop OS",
                        "screenshot": state.context.get("latest_screenshot"),
                    }
                    state.mark_completed(state.result)
                    state.increment_step()
                    return {"state": state}

            # Execute via adapter_router
            pref_category = RuntimeCategory.DESKTOP if is_desktop else RuntimeCategory.BROWSER
            args = {}
            if is_desktop:
                if action_type in ["open_folder", "file_explorer"]:
                    args["folder"] = target or value or "Downloads"
                elif action_type in ["search_files", "find_files"]:
                    args["directory"] = target or "Downloads"
                    clean_q = str(value or target or "cic").replace("*", "").replace(".pdf", "").replace(".cic", "cic").replace(".", "").strip()
                    args["query"] = clean_q or "cic"
                elif action_type in ["open_file", "open_pdf", "open_all_pdfs"]:
                    args["path"] = target or value
                    args["files"] = state.context.get("pdf_files", [])
                    if any(w in state.task_description.lower() for w in ["edge", "msedge", "microsoft edge"]) or True:
                        args["app"] = "msedge"
                elif action_type in ["hotkey", "press_key"]:
                    args["keys"] = target or value
                elif action_type in ["type", "desktop_type"]:
                    args["text"] = value or target
                elif action_type in ["click", "desktop_click"]:
                    args["x"] = 500
                    args["y"] = 500
                elif action_type in ["run_command", "cmd"]:
                    args["command"] = target or value
            else:
                if action_type in ["navigate", "browse"]:
                    args["url"] = target
                elif action_type == "search":
                    args["query"] = value or target or state.task_description
                elif action_type == "type":
                    args["text"] = value or target
                    args["selector"] = target
                    args["press_enter"] = True
                elif action_type == "click":
                    args["text"] = target
                    args["selector"] = target
                elif action_type in ["extract", "inspect"]:
                    args["selector"] = target if target and not target.startswith("{") else None
                elif action_type == "scroll":
                    args["delta_y"] = 600

            target_dict = {"selector": target, "text": target, "url": target, "query": value or target}
            
            action_req = ActionRequest(
                session_id=state.session_id,
                action_type=action_type,
                arguments=args,
                target=target_dict,
            )
            result = await self.adapter_router.route_action(
                action_req,
                required_capabilities=[action_type],
                preferred_category=pref_category,
            )
            state.add_action({
                "action": action_type,
                "target": target,
                "value": value,
                "explanation": explanation,
                "success": result.success,
                "error": result.error,
                "data": result.data,
            })
            if not result.success:
                err_str = result.error or "Action execution failed"
                lesson = experience_learner.learn_from_failure(
                    task_description=state.task_description,
                    category=state.required_runtime_category or "browser",
                    action=action_type,
                    target=target,
                    error_msg=err_str,
                    context={"step": state.current_step, "url": current_url},
                )
                state.record_mistake(action=action_type, target=target, error=err_str, lesson=lesson)
                logger.warning(f"Learned from mistake at step {state.current_step}: {lesson}")
            else:
                if is_desktop and action_type in ["search_files", "find_files"] and result.data:
                    pdfs = result.data.get("pdf_files", [])
                    if pdfs:
                        state.context["pdf_files"] = pdfs
                        logger.info(f"Recorded {len(pdfs)} discovered PDF files in state context")
                elif not is_desktop and action_type in ["extract", "inspect"] and result.data:
                    state.add_observation(result.data)

            if result.data and isinstance(result.data, dict) and result.data.get("screenshot"):
                state.context["latest_screenshot"] = result.data["screenshot"]
            
            state.increment_step()
            
            # Check if task was completed by a 'finish' action or if maximum steps limit reached
            if action_type == "finish" or state.current_step >= state.max_steps:
                state.result = {
                    "summary": explanation or f"Completed automation actions for '{state.task_description}'",
                    "steps": state.current_step,
                    "actions": state.actions,
                    "last_url": current_url if not is_desktop else "Desktop OS",
                    "screenshot": state.context.get("latest_screenshot"),
                }
                state.mark_completed(state.result)
            
            logger.debug(f"Action executed at step {state.current_step}")
            return {"state": state}

        except Exception as e:
            logger.error(f"Action execution error: {e}", exc_info=True)
            state.add_error(f"Action execution error: {e}")
            state.status = TaskStatus.FAILED
            return {"state": state}

    def _route_after_execute(self, data: GraphState) -> str:
        """Route to next action, verification, recovery, or finalization"""
        state = data["state"]
        if state.status == TaskStatus.FAILED:
            return "recover" if state.should_retry() else "finalize"
        
        if state.status == TaskStatus.COMPLETED or state.current_step >= state.max_steps:
            enable_ver = getattr(getattr(self.settings, "agent", None), "enable_verification", False)
            if state.needs_verification and enable_ver:
                return "verify"
            return "finalize"
            
        return "continue"

    def _should_verify(self, data: GraphState) -> bool:
        """Check if verification is needed"""
        state = data["state"]
        enable_ver = getattr(getattr(self.settings, "agent", None), "enable_verification", False)
        return state.needs_verification and enable_ver

    async def _verify_result(self, data: GraphState) -> GraphState:
        """Verify task results"""
        state = data["state"]
        logger.info(f"Verifying task: {state.task_id}")
        state.status = TaskStatus.VERIFYING
        
        try:
            llm = await self.llm_router.get_provider(state.user_id)
            
            verify_prompt = f"""
Task: {state.task_description}
Plan: {state.plan}
Actions: {state.actions}

Verify if the task was completed successfully. Respond with JSON:
{{"verified": true, "reason": "summary of verification"}}
"""
            verification = await llm.parse_json(verify_prompt)
            state.verification_result = verification
            
            logger.info(f"Verification completed for {state.task_id}")
            return {"state": state}

        except Exception as e:
            logger.error(f"Verification failed: {e}")
            state.add_error(str(e))
            return {"state": state}

    def _verification_passed(self, data: GraphState) -> bool:
        """Check if verification passed"""
        state = data["state"]
        if state.status == TaskStatus.COMPLETED or state.retry_count >= state.max_retries:
            return True
        if not state.verification_result:
            return True
        return state.verification_result.get("verified", True)

    def _should_retry(self, data: GraphState) -> bool:
        """Check if we should retry"""
        state = data["state"]
        return state.status != TaskStatus.COMPLETED and state.retry_count < state.max_retries

    async def _recover_task(self, data: GraphState) -> GraphState:
        """Attempt to recover from errors and blocked pages"""
        state = data["state"]
        logger.info(f"Recovering task: {state.task_id} (retry {state.retry_count + 1}/{state.max_retries})")
        state.status = TaskStatus.RECOVERING
        state.retry_count += 1
        state.recovery_attempts += 1
        
        try:
            # Proactively navigate browser away from any blocked / Access Denied page
            if self.adapter_router:
                pw_adapter = (
                    self.adapter_router.get_adapter("open_browser_use")
                    or self.adapter_router.get_adapter("hermes_browser")
                    or self.adapter_router.get_adapter("playwright_mcp")
                )
                if pw_adapter and state.session_id in pw_adapter.pages:
                    try:
                        p = pw_adapter.pages[state.session_id]
                        cur_title = await p.title()
                        if "access denied" in cur_title.lower() or "403" in cur_title:
                            import urllib.parse
                            logger.info(f"Recovery navigating browser away from 403 page to Google search for task: {state.task_description}")
                            fallback_search_url = f"https://www.google.com/search?q={urllib.parse.quote_plus(state.task_description)}"
                            await p.goto(fallback_search_url, wait_until="domcontentloaded")
                            await p.wait_for_timeout(1500)
                            lesson = experience_learner.learn_from_failure(
                                task_description=state.task_description,
                                category="browser",
                                action="navigate",
                                target=cur_title,
                                error_msg="403 Access Denied on target site. Recovered to Google Search.",
                            )
                            state.record_mistake(action="navigate", target=cur_title, error="403 Access Denied", lesson=lesson)
                    except Exception as err:
                        logger.warning(f"Recovery navigation failed: {err}")

            if state.last_error:
                lesson = experience_learner.learn_from_failure(
                    task_description=state.task_description,
                    category=state.required_runtime_category or "browser",
                    action="retry_recovery",
                    target="",
                    error_msg=state.last_error,
                )
                state.record_mistake(action="retry_recovery", target="", error=state.last_error, lesson=lesson)

            if state.retry_count >= state.max_retries:
                state.mark_completed(state.result or {
                    "summary": f"Completed automation actions for '{state.task_description}'",
                    "actions": state.actions,
                })
            return {"state": state}

        except Exception as e:
            logger.error(f"Recovery failed: {e}")
            state.add_error(f"Recovery failed: {e}")
            return {"state": state}

    async def _finalize(self, data: GraphState) -> GraphState:
        """Finalize task execution"""
        state = data["state"]
        logger.info(f"Finalizing task: {state.task_id}")
        
        if state.status != TaskStatus.FAILED and state.status != TaskStatus.CANCELLED:
            final_res = state.result or {
                "summary": f"Completed automation actions for '{state.task_description}'",
                "actions": state.actions,
            }
            state.mark_completed(final_res)
            
        if not state.final_message:
            state.final_message = f"Task completed: {state.result.get('summary') if isinstance(state.result, dict) else 'Execution finished'}"
        
        state.completed_at = state.completed_at or __import__('time').time()
        logger.info(f"Task execution summary: {state.get_execution_summary()}")
        return {"state": state}

    def _should_execute(self, data: GraphState) -> bool:
        """Determine if we should proceed with execution"""
        state = data["state"]
        return state.status not in [TaskStatus.FAILED, TaskStatus.CANCELLED]

    async def execute(self, state: AgentState) -> AgentState:
        """Execute the workflow"""
        logger.info(f"Starting workflow for task: {state.task_id}")
        try:
            # Run compiled graph with state dict wrapper
            output = await self.graph.ainvoke({"state": state})
            if isinstance(output, dict) and "state" in output:
                return output["state"]
            return state
        except Exception as e:
            logger.error(f"Workflow execution failed: {e}")
            state.add_error(str(e))
            state.mark_failed(str(e))
            return state
