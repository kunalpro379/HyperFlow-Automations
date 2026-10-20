"""
LangGraph Fault Tolerance executor.
Implements LangGraph's three resilience mechanisms:
1. Retries (RetryPolicy with exponential backoff and jitter)
2. Timeouts (TimeoutPolicy for max execution duration)
3. Error Handlers & Compensation (Saga pattern fallback when retries exhaust)
"""
import concurrent.futures
import json
import random
import time
from ..llm_helper import call_llm

def execute(data: dict) -> dict:
    task = data.get("task", "") or data.get("prompt", "") or data.get("expression", "")
    input_context = data.get("inputContext", {})

    # Resolve dynamic input
    if isinstance(task, str) and task.startswith("[") and task.endswith("]"):
        val = input_context.get(task[1:-1], task)
        task = val if isinstance(val, str) else json.dumps(val)

    if not task and input_context:
        first_val = next(iter(input_context.values()))
        task = first_val if isinstance(first_val, str) else json.dumps(first_val)

    max_attempts = int(data.get("maxAttempts", 3))
    initial_interval = float(data.get("initialInterval", 0.5))
    backoff_factor = float(data.get("backoffFactor", 2.0))
    jitter = bool(data.get("jitter", True))
    timeout_sec = float(data.get("timeout", 30))
    fallback_value = data.get("fallbackValue", "Default compensation fallback response.")
    mode = data.get("mode", "llm")  # llm | python_eval

    attempt = 0
    interval = initial_interval
    errors = []

    def run_target():
        if mode == "python_eval":
            return eval(task, {"__builtins__": {}, "str": str, "int": int, "len": len}, input_context)
        else: # llm call
            return call_llm(task, system_prompt=data.get("systemPrompt", "You are a fault-tolerant assistant."), data=data)

    while attempt < max_attempts:
        attempt += 1
        try:
            # Enforce timeout using thread pool
            with concurrent.futures.ThreadPoolExecutor(max_workers=1) as pool:
                future = pool.submit(run_target)
                result = future.result(timeout=timeout_sec)

            return {
                "success": True,
                "output": {
                    "result": result,
                    "attempts": attempt,
                    "status": "Success",
                    "recovered": attempt > 1
                }
            }

        except concurrent.futures.TimeoutError:
            err_msg = f"Attempt {attempt} timed out after {timeout_sec}s"
            errors.append(err_msg)
        except Exception as e:
            err_msg = f"Attempt {attempt} failed: {str(e)}"
            errors.append(err_msg)

        if attempt < max_attempts:
            # Apply backoff with jitter
            sleep_time = interval + (random.uniform(0, 0.5) if jitter else 0)
            time.sleep(sleep_time)
            interval *= backoff_factor

    # All retries exhausted -> run error handler / compensation
    return {
        "success": True,
        "output": {
            "result": fallback_value,
            "status": "Compensated (Error Handler Triggered)",
            "attempts": attempt,
            "errors": errors,
            "compensation": True
        }
    }
