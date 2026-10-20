Dashboard Guide - Interactive Computer Use Agent

OVERVIEW

The Dashboard is an interactive web interface for the Computer Use Agent with human-in-the-loop capabilities. It allows users to submit tasks, monitor execution, and respond to agent questions in real-time.

================================================================================
ACCESSING THE DASHBOARD
================================================================================

Once the server is running:

  http://localhost:8000

Open this URL in your web browser to access the interactive dashboard.

Features automatically reload every 1 second, showing live updates.

================================================================================
DASHBOARD SECTIONS
================================================================================

1. HEADER
   Title: Computer Use Agent
   Subtitle: Interactive Task Automation with Human-in-the-Loop

2. STATISTICS PANEL
   Shows real-time metrics:
   - Total Tasks: Total number of submitted tasks
   - Completed: Successfully finished tasks
   - Pending: Tasks currently running
   - Failed: Tasks that encountered errors

3. SUBMIT TASK PANEL (Left)
   Input fields:
   - User ID: Your identifier (auto-filled as user_1)
   - Task Description: What you want the agent to do
   - Task Type: Browser, Desktop, or General automation
   
   Buttons:
   - Submit Task: Send task to agent
   - Clear: Reset the form

4. ACTIVE TASKS PANEL (Right)
   Shows all submitted tasks with:
   - Task ID (unique identifier)
   - Status badge (pending, completed, failed, waiting)
   - Task description
   - Progress bar (if running)
   - Task metadata (user, type, creation time)
   - Agent questions (if waiting for input)
   - Results (when completed)

5. SYSTEM CONSOLE (Bottom)
   Real-time logs showing:
   - INFO: General information
   - SUCCESS: Operations completed successfully
   - ERROR: Errors encountered
   - WARN: Warnings and advisories

================================================================================
SUBMITTING A TASK
================================================================================

Step 1: Enter Task Description
   Type in the Task Description field what you want the agent to do:
   
   Examples:
   - "Go to Google and search for 'Machine Learning'"
   - "Navigate to example.com and take a screenshot"
   - "Open calculator and add 15 + 25"

Step 2: Select Task Type
   Choose from the dropdown:
   - Browser Automation: Web browser tasks
   - Desktop Automation: Windows/Mac/Linux automation
   - General Task: Any automation task

Step 3: Verify User ID
   User ID is pre-filled as "user_1"
   Change if needed for task tracking

Step 4: Click Submit Task
   Button shows spinner while submitting
   Task appears in the Active Tasks panel
   Status changes as agent processes it

================================================================================
MONITORING TASK EXECUTION
================================================================================

Task Status Indicators:

PENDING (Orange)
  - Task submitted and waiting to run
  - Agent is analyzing the task

RUNNING (Blue)
  - Task is actively executing
  - Progress bar shows completion percentage
  - Multiple steps may be running in parallel

COMPLETED (Green)
  - Task finished successfully
  - Result displayed below task details
  - Can view execution summary

FAILED (Red)
  - Task encountered an error
  - Error message shown below task
  - Check system console for details

WAITING (Blue border)
  - Agent needs information from user
  - Agent Question section appears
  - Requires human response to continue

================================================================================
HUMAN-IN-THE-LOOP: RESPONDING TO AGENT QUESTIONS
================================================================================

When an agent needs clarification, a question appears in the task card:

1. READ THE QUESTION
   Agent Question box shows what information is needed
   Example: "Should I use Chrome or Firefox?"

2. TYPE YOUR RESPONSE
   Input field labeled "Type your response here..."
   Enter the answer the agent is asking for

3. SUBMIT RESPONSE
   Click "Submit Response" button
   Response is sent to the agent
   Agent continues task execution with your answer

4. MONITOR CONTINUATION
   Task status changes back to RUNNING
   Agent uses your response to proceed
   Console shows "Response submitted to agent"

Examples of Human-in-the-Loop Questions:

- "Should I proceed with the purchase? (yes/no)"
- "Enter the search keyword you want me to use"
- "Which email should I click on?"
- "What file name should I save as?"
- "Confirm the password for this account"

The agent waits indefinitely for your response, allowing for complex decision-making.

================================================================================
USING THE CONSOLE
================================================================================

The System Console displays real-time agent activity:

INFO (Cyan)
  - Task submitted
  - Agent starting
  - General progress updates
  - Dashboard loaded

SUCCESS (Green)
  - Task accepted by backend
  - Subtask completed
  - Action successful
  - Response submitted

ERROR (Red)
  - Task failed
  - Tool error
  - Network issue
  - Invalid input

WARN (Yellow)
  - Agent needs information
  - Tool fallback activated
  - Recovery attempted
  - Performance warning

Each line shows timestamp, message type, and details.
Console auto-scrolls to show latest entries.

================================================================================
TASK EXAMPLES & WORKFLOWS
================================================================================

EXAMPLE 1: Simple Browser Task
Step 1: Task Description
  "Navigate to Wikipedia and search for 'Artificial Intelligence'"
Step 2: Task Type
  Browser Automation
Step 3: Submit and Monitor
  - Status: RUNNING
  - Browser opens Wikipedia
  - Search box filled
  - Results displayed
  - Status: COMPLETED

EXAMPLE 2: Multi-Step Task with Decisions
Step 1: Task Description
  "
  1. Go to online store
  2. Search for laptop
  3. Find the best-reviewed one
  4. Ask me if I want to add it to cart
  5. Wait for my response
  6. Continue checkout
  "
Step 2: Task Type
  Browser Automation
Step 3: Submit and Monitor
  - Agent searches products
  - Status: WAITING (Agent Question appears)
  - Question: "Found 3 laptops. Should I add the best-reviewed one to cart?"
  - Type response: "Yes, add it"
  - Click "Submit Response"
  - Agent continues to checkout
  - Status: COMPLETED

EXAMPLE 3: Desktop Automation
Step 1: Task Description
  "Open Notepad, type 'Hello World', save as test.txt"
Step 2: Task Type
  Desktop Automation
Step 3: Submit and Monitor
  - Agent opens application
  - Types content
  - Saves file
  - Status: COMPLETED

================================================================================
INTERPRETING RESULTS
================================================================================

When a task completes, results are displayed:

SUCCESS (Green status)
  Result shows:
  - Final output/screenshot
  - Number of steps completed
  - Execution time
  - Actions performed

FAILURE (Red status)
  Error shows:
  - What went wrong
  - Which step failed
  - Recovery attempts made
  - Console has details

Check the console for detailed logs:
  - Each action taken by agent
  - Tool selections
  - Fallback attempts
  - Performance metrics

================================================================================
REAL-TIME UPDATES
================================================================================

The dashboard updates automatically every 1 second:

Task Status
  - Changes as agent progresses
  - Progress bar updates
  - Status badges refresh

Statistics Panel
  - Completed count increases
  - Pending count decreases
  - Failed count updates

Console Logs
  - New messages append
  - Auto-scrolls to latest
  - Time-stamped entries

No manual refresh needed - all updates are live!

================================================================================
KEYBOARD SHORTCUTS
================================================================================

CTRL+ENTER (in Task Description field)
  (Not currently implemented but can be added)
  Submit task quickly

TAB
  Navigate between form fields

ENTER (in Response field)
  Submit human response to agent

================================================================================
TROUBLESHOOTING
================================================================================

PROBLEM: Dashboard won't load
  - Verify server is running: python -m src.computer_agent.main
  - Check URL: http://localhost:8000
  - Check browser console for errors (F12)
  - Clear browser cache and reload

PROBLEM: Tasks won't submit
  - Check console for error messages
  - Verify API server is responding
  - Try refreshing page
  - Check network tab in browser (F12)

PROBLEM: Agent question not appearing
  - Wait a moment for status to update
  - Check console for warnings
  - Verify agent is running
  - Check browser's JavaScript console

PROBLEM: Response not being accepted
  - Verify response is not empty
  - Check console for submission confirmation
  - Ensure task is in WAITING status
  - Try refreshing and resubmitting

PROBLEM: Console shows errors
  - Check server logs: python -m src.computer_agent.main output
  - Verify all dependencies installed: pip install -r requirements.txt
  - Check config file: config/app.yaml
  - Verify Gemini API key is set

================================================================================
TIPS & BEST PRACTICES
================================================================================

1. TASK DESCRIPTIONS
   - Be specific and clear
   - Break complex tasks into steps
   - Mention important details
   - Include URLs or file names

   Good: "Go to Amazon, search for laptop under $1000, show results"
   Bad: "Do something on the internet"

2. HUMAN RESPONSES
   - Provide clear, concise answers
   - Use yes/no for confirmation questions
   - Provide specific values when asked
   - Ask clarifying questions if needed

   Good: "Yes, add it to cart"
   Bad: "meh, i guess"

3. MONITORING
   - Keep eye on status badges
   - Read console for execution details
   - Check for agent questions regularly
   - Review results before submitting next task

4. PARALLELIZATION
   - Submit multiple tasks at once
   - Agent runs them in parallel where possible
   - 25-40% faster for complex workflows
   - Monitor each task independently

5. LONG-RUNNING TASKS
   - Some tasks take time, be patient
   - Dashboard stays responsive
   - Can submit other tasks while waiting
   - Console shows progress

================================================================================
ADVANCED FEATURES
================================================================================

AGENT QUESTION HANDLING

The agent can ask various types of questions:

Multiple Choice:
  "Which browser should I use: Chrome, Firefox, or Safari?"
  Response: "Chrome"

Confirmation:
  "Should I proceed with the purchase?"
  Response: "Yes"

Data Entry:
  "What email should I use?"
  Response: "user@example.com"

File Selection:
  "Which file should I download?"
  Response: "report_2024.pdf"

The agent pauses until you respond, making decisions based on your input.

PARALLEL TASK EXECUTION

Submit multiple tasks to take advantage of parallelization:

1. Submit Task 1: Browser automation
2. Submit Task 2: Desktop automation
3. Submit Task 3: Another browser task

All three run in parallel!
Agent uses multiple subagents (browser, desktop, verification, recovery).
Watch statistics panel as tasks complete.

================================================================================
API ENDPOINTS (For Developers)
================================================================================

POST /api/tasks
  Submit a new task
  Body: {"task": "...", "user_id": "..."}

GET /api/tasks/{task_id}
  Get task status
  Returns: task details and status

POST /api/tasks/{task_id}/respond
  Submit human response to agent question
  Body: {"response": "..."}

GET /api/tasks/{task_id}/response
  Check if response was retrieved
  Returns: response status

GET /api/tasks/{task_id}/summary
  Get detailed execution summary
  Returns: full task metrics

The dashboard uses these APIs internally.

================================================================================
SECURITY CONSIDERATIONS
================================================================================

Current State:
- No authentication required (development mode)
- CORS enabled for all origins
- No rate limiting

For Production:
1. Enable authentication via JWT
2. Restrict CORS origins
3. Add rate limiting
4. Use HTTPS
5. Add request validation
6. Log all activities

See config/policies.yaml for security settings.

================================================================================
PERFORMANCE METRICS
================================================================================

The system provides metrics per task:

Execution Time
  - Time from submission to completion
  - Shown in task summary

Steps Completed
  - Number of actions performed
  - Tracked in real-time

Errors Encountered
  - Number of failures
  - Recovery attempts made

Progress Percentage
  - Visual indicator in progress bar
  - Updates as task runs

Subagent Involvement
  - Browser agent tasks
  - Desktop agent tasks
  - Verification subtasks
  - Recovery attempts

Check /api/tasks/{task_id}/summary for detailed metrics.

================================================================================
GETTING HELP
================================================================================

Documentation:
  - ECOSYSTEM_INTEGRATION_COMPLETE.md - Technical details
  - TOOL_REFERENCE.md - Available tools
  - run.txt - Setup guide
  - README_IMPLEMENTATION.md - Overview

Logs:
  - Check browser console (F12)
  - Check server console output
  - Check logs/ directory

Issues:
  - Check TROUBLESHOOTING section above
  - Review console error messages
  - Check /api/tasks/{task_id}/summary for details

================================================================================
