"""
LangGraph Evaluator-Optimizer executor.
Implements the generator-evaluator iterative loop:
1. Generator creates a response.
2. Evaluator inspects against criteria / rubrics and returns a grade and specific feedback.
3. If criteria are met, loop terminates with acceptance.
4. If not met, feedback is fed back into Generator to refine the draft.
"""
import json
import re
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

    criteria = data.get("criteria", "Accuracy, clarity, depth, and adherence to requirements.")
    max_iterations = int(data.get("maxIterations", 3))

    iteration = 0
    feedback = ""
    current_draft = ""
    history = []

    try:
        while iteration < max_iterations:
            iteration += 1

            # ── 1. Generator Call ──
            if feedback:
                generator_prompt = (
                    f"Topic/Request: {topic}\n\n"
                    f"Previous Draft:\n{current_draft}\n\n"
                    f"Evaluator Critique & Feedback:\n{feedback}\n\n"
                    f"Revise and significantly improve the draft by strictly addressing the critique above."
                )
            else:
                generator_prompt = (
                    f"Generate a high-quality, comprehensive response for:\n\nTopic/Request: {topic}"
                )

            current_draft = call_llm(generator_prompt, system_prompt="You are an expert generator aiming for perfection.", data=data)

            # ── 2. Evaluator Call ──
            eval_prompt = (
                f"Topic/Request: {topic}\n\n"
                f"Candidate Response:\n{current_draft}\n\n"
                f"Evaluation Criteria: {criteria}\n\n"
                f"Evaluate whether the candidate response meets all criteria.\n"
                f"Respond ONLY in valid JSON format:\n"
                f"{{\n"
                f'  "grade": "Pass" or "Fail",\n'
                f'  "score": (integer 1-10),\n'
                f'  "critique": "Specific actionable points for improvement if failed, or what made it succeed"\n'
                f"}}"
            )

            eval_res = call_llm(eval_prompt, system_prompt="You are a strict, objective evaluation judge.", data=data)
            
            grade = "Pass"
            score = 10
            critique = "Approved"

            match = re.search(r'\{.*\}', eval_res, re.DOTALL)
            if match:
                try:
                    parsed = json.loads(match.group(0))
                    grade = parsed.get("grade", "Pass")
                    score = parsed.get("score", 8)
                    critique = parsed.get("critique", "")
                except Exception:
                    grade = "Pass" if "pass" in eval_res.lower() else "Fail"
            else:
                grade = "Pass" if "pass" in eval_res.lower() else "Fail"

            is_pass = grade.strip().lower() in ("pass", "accepted", "true", "good")

            history.append({
                "iteration": iteration,
                "draft": current_draft,
                "grade": grade,
                "score": score,
                "critique": critique
            })

            if is_pass:
                break

            feedback = critique

        return {
            "success": True,
            "output": {
                "final_output": current_draft,
                "status": "Accepted" if is_pass else "Max Iterations Reached",
                "iterations_completed": iteration,
                "score": history[-1].get("score", 10),
                "evaluation_history": history
            }
        }

    except Exception as e:
        return {"error": f"Evaluator-Optimizer failed: {str(e)}"}
