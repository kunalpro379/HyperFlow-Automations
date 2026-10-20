Dashboard Quick Start - 5 Minutes to First Task

STEP 1: Start the Server (30 seconds)

Open PowerShell:

  cd "C:\Users\admin\Downloads\WorkflowEngine 2\WorkflowEngine\Backend\MCPs\MCPBrowser"
  python -m src.computer_agent.main

Wait for message:
  "Uvicorn running on http://0.0.0.0:8000"


STEP 2: Open Dashboard (10 seconds)

Open browser:
  http://localhost:8000

You should see:
  - Purple header "Computer Use Agent"
  - Stats panel (0 Total Tasks)
  - Task submission form on left
  - Empty tasks list on right
  - Dark console at bottom


STEP 3: Submit Your First Task (1 minute)

In the Task Description field, type:
  "Go to Google and take a screenshot"

Click "Submit Task"

Expected behavior:
  - Status changes to PENDING
  - Task appears in Active Tasks list
  - Console shows "[timestamp] INFO: Task submitted"


STEP 4: Watch Execution (2-3 minutes)

Task will progress:
  1. PENDING - Agent analyzing task
  2. RUNNING - Browser opening, navigating
  3. COMPLETED - Screenshot taken, results shown

Console shows each step:
  - Browser automation starting
  - Page loading
  - Screenshot captured
  - Task completed

Stats update:
  - Completed Tasks: 1
  - Pending Tasks: 0


STEP 5: Try Human-in-the-Loop (Optional, 1 minute)

Submit a task that needs decisions:
  "Open calculator. Type 5 + 3. Ask me if result looks correct"

When agent asks:
  - Task status shows WAITING
  - Agent Question appears in task card
  - Input field shows "Type your response here..."

Type response:
  "Yes, looks correct"

Click "Submit Response"

Agent continues and completes task!


DASHBOARD LAYOUT

Top Section (Stats):
  [Total] [Completed] [Pending] [Failed]

Main Section (2 columns):
  Left: Submit Task Form
    - User ID field
    - Task Description textarea
    - Task Type dropdown
    - Buttons

  Right: Active Tasks
    - Lists all submitted tasks
    - Shows status, progress
    - Agent questions appear here
    - Results shown when done

Bottom Section (Console):
  - Real-time logs
  - Colored by type (info, success, error, warn)
  - Auto-scrolls to latest


QUICK EXAMPLES

Example 1 - Simple Navigation:
  Task: "Go to example.com and take a screenshot"
  Result: Browser opens, takes screenshot, done
  Time: 5-10 seconds

Example 2 - Search Task:
  Task: "Go to Google, search for 'AI', take screenshot of results"
  Result: Google opens, search typed, results shown
  Time: 10-15 seconds

Example 3 - Human Decision:
  Task: "
    1. Open Google
    2. Ask me what to search for
    3. Search for my answer
    4. Show results
  "
  Result: Asks question, waits for answer, proceeds
  Time: 20-30 seconds + your response time

Example 4 - Multiple Tasks:
  Task 1: "Google search"
  Task 2: "Open Wikipedia"
  Task 3: "Take screenshot"
  Result: All run in parallel!
  Time: Faster than sequential


TIPS FOR FIRST USE

1. START SIMPLE
   Don't try complex tasks first
   Single action tasks are easiest
   "Take a screenshot" is simplest

2. WATCH THE CONSOLE
   Console shows exactly what's happening
   Helps understand agent behavior
   Error messages appear there

3. CHECK STATUS BADGES
   Green = success
   Orange = pending
   Red = failed
   Blue = waiting for you

4. RESPOND QUICKLY
   When agent asks, answer promptly
   Agent pauses and waits
   No time limit on your response

5. MONITOR STATISTICS
   Watch the stat cards update
   Completed count increases
   Performance visible in real-time


COMMON FIRST MISTAKES

Mistake 1: Too Complex Task
  Wrong: "Automate entire workflow"
  Right: "Navigate to site and screenshot"
  Fix: Break into smaller tasks

Mistake 2: Unclear Description
  Wrong: "Do something on internet"
  Right: "Go to Google, search for Python, take screenshot"
  Fix: Be specific and clear

Mistake 3: Not Responding to Questions
  Wrong: Leave tab idle when question appears
  Right: Answer promptly when agent asks
  Fix: Keep browser tab visible

Mistake 4: Expecting Instant Results
  Wrong: Refresh immediately after submit
  Right: Wait for processing
  Fix: Tasks take 2-10 seconds typically


TROUBLESHOOTING FIRST RUN

Dashboard won't load?
  - Check server is running
  - Verify URL: http://localhost:8000
  - Try different browser
  - Check localhost:8000/docs for API

Task won't submit?
  - Check console for error
  - Verify server is running
  - Try simpler task description
  - Check browser console (F12)

Task shows error?
  - Read error message carefully
  - Try different URL or action
  - Check internet connection
  - Verify URL is valid

Agent asks confusing question?
  - Read carefully
  - Answer simply and clearly
  - If unclear, guess or ask in response
  - Agent will handle unclear answers

Console shows nothing?
  - Page may not have loaded
  - Refresh browser
  - Check network tab (F12)
  - Verify API server running


WHAT'S HAPPENING BEHIND THE SCENES

1. SUBMISSION
  - Your task description sent to backend
  - Server creates task ID
  - Task stored in memory

2. DECOMPOSITION
  - LLM analyzes task
  - Breaks into subtasks
  - Plans execution steps

3. EXECUTION
  - Subagents process subtasks in parallel
  - Browser agent handles navigation
  - Verification agent checks results
  - Recovery agent handles errors

4. MONITORING
  - Status updates every second
  - Progress tracked in real-time
  - Console logs each action
  - Results collected

5. RESPONSE
  - Results returned to dashboard
  - Task marked complete
  - Stats updated
  - Next task can start


NEXT STEPS AFTER QUICK START

1. Read DASHBOARD_GUIDE.md
   - Detailed feature explanation
   - Advanced options
   - Human-in-the-loop examples

2. Try Complex Tasks
   - Multi-step workflows
   - Human decisions
   - Parallel execution

3. Monitor Execution
   - Watch console logs
   - Check performance stats
   - See recovery in action

4. Explore API
   - Get /api/tools - see available tools
   - Get /api/tasks - see task history
   - Read /api/docs - API documentation (Swagger UI)

5. Read Documentation
   - ECOSYSTEM_INTEGRATION_COMPLETE.md
   - TOOL_REFERENCE.md
   - INTEGRATION_SUMMARY.md


FIVE EXAMPLE TASKS TO TRY

Task 1 (Simplest):
  "Take a screenshot of the desktop"

Task 2 (Browser):
  "Open Google and search for Python"

Task 3 (Multiple Steps):
  "Go to Wikipedia, search for AI, take screenshot"

Task 4 (Human Decision):
  "Open Google, ask me what to search, search, show results"

Task 5 (Complex Workflow):
  "
  1. Open email
  2. Check inbox count
  3. Ask me if I want to respond to first email
  4. If yes, open first email
  5. Take screenshot
  "


PERFORMANCE BASELINE

Expected times on typical machine:

Simple task: 2-5 seconds
  Example: Take screenshot

Browser navigation: 5-10 seconds
  Example: Open Google

Search task: 10-15 seconds
  Example: Google search + wait for results

Human decision: 20-30 seconds + your response time
  Example: Ask question, wait for answer

Complex workflow: 30+ seconds
  Example: Multiple steps, human decisions

Parallel tasks: 1.5-2x faster
  Example: Run 4 tasks in parallel


GETTING SUPPORT

1. Check DASHBOARD_GUIDE.md for detailed help
2. Review TROUBLESHOOTING section in this file
3. Check browser console (F12) for errors
4. Check server console output
5. Read task execution logs in bottom console

Most issues are solved by:
  - Restarting server
  - Clearing browser cache
  - Trying simpler task
  - Checking internet connection


READY TO GO!

You now know:
  - How to access dashboard
  - How to submit tasks
  - How to respond to agent questions
  - How to read results
  - Where to find help

Start exploring!

Submit a task: "Go to Google and take a screenshot"

The Computer Use Agent is ready to help!

================================================================================
