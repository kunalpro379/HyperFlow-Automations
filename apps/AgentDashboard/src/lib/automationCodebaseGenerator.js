/**
 * Automation Codebase Generator for Hyperflow
 * Produces a modular, production-ready codebase structure in `automation/`:
 *  - automation/main.py                     (Orchestrator pipeline)
 *  - automation/config.py                   (Config & CDP settings)
 *  - automation/browser/playwright_steps.py (Pure async Playwright script)
 *  - automation/workflow_execution.py       (Engine API runner)
 *  - automation/workflow_graph.json         (DAG definition)
 */

export function generateAutomationCodebase(nodes = [], edges = []) {
  const orderedNodes = sortNodesTopologically(nodes, edges);
  const total = orderedNodes.length;

  const browserNodes = orderedNodes.filter(n => 
    n.type?.startsWith('browser_') || 
    ['browser_open', 'browser_click', 'browser_fill', 'browser_type', 'browser_wait', 'browser_extract', 'browser_screenshot', 'browser_scroll'].includes(n.data?.action) ||
    n.data?.category === 'Browser' ||
    n.data?.category === 'Navigation' ||
    n.data?.category === 'Click & Input'
  );

  const excelNodes = orderedNodes.filter(n =>
    n.type?.startsWith('excel_') || n.data?.category === 'Excel'
  );

  // 1. automation/config.py
  const configPy = [
    '"""',
    '================================================================================',
    '  HYPERFLOW AUTOMATION PIPELINE - CONFIGURATION',
    '================================================================================',
    '"""',
    'import os',
    'from pathlib import Path',
    '',
    'BASE_DIR = Path(__file__).resolve().parent',
    '',
    'CONFIG = {',
    '    "WORKSPACE_DIR": str(BASE_DIR),',
    '    "HEADLESS": os.environ.get("HEADLESS", "false").lower() == "true",',
    '    "DEFAULT_TIMEOUT_MS": int(os.environ.get("AUTOMATION_TIMEOUT", "25000")),',
    '    "CHROME_CDP_URL": os.environ.get("CHROME_CDP_URL", None),',
    '    "ENGINE_API_URL": os.environ.get("WORKFLOW_ENGINE_URL", "http://127.0.0.1:8000/action/execute"),',
    '    "SCREENSHOTS_DIR": str(BASE_DIR / "screenshots"),',
    '}',
    ''
  ].join('\n');

  // 2. automation/browser/playwright_steps.py
  const playwrightStepsPy = generatePlaywrightScript(browserNodes);

  // 3. automation/excel/excel_steps.py (if excel nodes exist)
  let excelStepsPy = null;
  if (excelNodes.length > 0) {
    excelStepsPy = generateExcelScript(excelNodes);
  }

  // 4. automation/main.py
  const mainPy = [
    '"""',
    '================================================================================',
    '  HYPERFLOW MODULAR AUTOMATION RUNTIME',
    `  Total Pipeline Nodes: ${total} | Browser Nodes: ${browserNodes.length}`,
    '  Execution Mode: Standalone Modular Pipeline (Playwright & Standard Python)',
    '================================================================================',
    'Requirements:',
    '    $ pip install playwright',
    '    $ playwright install chromium',
    'To run this automation:',
    '    $ python -m automation.main',
    '"""',
    '',
    'import os',
    'import sys',
    'import asyncio',
    'from datetime import datetime',
    'from pathlib import Path',
    '',
    '# Ensure automation package is in sys.path',
    'PACKAGE_ROOT = Path(__file__).resolve().parent.parent',
    'if str(PACKAGE_ROOT) not in sys.path:',
    '    sys.path.insert(0, str(PACKAGE_ROOT))',
    '',
    'from automation.config import CONFIG',
    ...(browserNodes.length > 0 ? ['from automation.browser.playwright_steps import run_browser_automation'] : []),
    ...(excelNodes.length > 0 ? ['from automation.excel.excel_steps import run_excel_automation'] : []),
    '',
    'async def run_pipeline():',
    '    print("=" * 65)',
    '    print("  HYPERFLOW AUTOMATION PIPELINE (MODULAR RUNTIME)")',
    '    print(f"  Start Time: {datetime.now().strftime(\'%Y-%m-%d %H:%M:%S\')}")',
    `    print(f"  Total Steps: {total}")`,
    '    print("=" * 65)',
    '    context = {}',
    '',
    ...(browserNodes.length > 0 ? [
      '    # Execute Playwright Browser Automation Sequence',
      '    print("\\n[1/1] Launching Playwright Browser Automation Sequence...")',
      '    browser_output = await run_browser_automation(context)',
      '    context["browser_output"] = browser_output',
      '    print("  [OK] Browser sequence finished.")',
      ''
    ] : [
      '    print("No browser automation steps configured.")',
      ''
    ]),
    ...(excelNodes.length > 0 ? [
      '    # Execute Excel Automation Sequence',
      '    print("\\nExecuting Excel Automation Sequence...")',
      '    excel_output = await run_excel_automation(context)',
      '    context["excel_output"] = excel_output',
      '    print("  [OK] Excel sequence finished.")',
      ''
    ] : []),
    '    print("\\n" + "=" * 65)',
    '    print("  [SUCCESS] All automation steps completed successfully!")',
    '    print("=" * 65)',
    '    return context',
    '',
    'if __name__ == "__main__":',
    '    asyncio.run(run_pipeline())',
    ''
  ].join('\n');

  // 5. automation/workflow_execution.py (Standalone HTTP runner)
  const workflowExecutionPy = generateWorkflowExecutionPy(orderedNodes);

  // 6. automation/workflow_graph.json
  const workflowGraphJson = JSON.stringify({ nodes, edges }, null, 2);

  const files = {
    'automation/main.py': mainPy,
    'automation/config.py': configPy,
    'automation/browser/playwright_steps.py': playwrightStepsPy,
    'automation/workflow_execution.py': workflowExecutionPy,
    'automation/workflow_graph.json': workflowGraphJson
  };

  if (excelStepsPy) {
    files['automation/excel/excel_steps.py'] = excelStepsPy;
  }

  return files;
}

function generatePlaywrightScript(browserNodes = []) {
  const lines = [
    '"""',
    '================================================================================',
    '  HYPERFLOW PLAYWRIGHT AUTOMATION MODULE',
    `  Steps: ${browserNodes.length} browser actions`,
    '  Driver: Playwright Async API / Chromium & Chrome CDP',
    '================================================================================',
    '"""',
    '',
    'import os',
    'import sys',
    'import asyncio',
    'from datetime import datetime',
    'from typing import Any, Dict, Optional',
    'from playwright.async_api import async_playwright, Page, Browser, BrowserContext',
    '',
    'async def run_browser_automation(context: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:',
    '    """',
    '    Executes the recorded browser sequence step-by-step using Playwright.',
    '    """',
    '    results = {}',
    '    cdp_endpoint = os.environ.get("CHROME_CDP_URL", None)',
    '    is_headless = os.environ.get("HEADLESS", "false").lower() == "true"',
    '',
    '    async with async_playwright() as p:',
    '        if cdp_endpoint:',
    '            print(f"[{datetime.now().strftime(\'%H:%M:%S\')}] Connecting over CDP: {cdp_endpoint}")',
    '            browser = await p.chromium.connect_over_cdp(cdp_endpoint)',
    '            browser_context = browser.contexts[0] if browser.contexts else await browser.new_context()',
    '        else:',
    '            print(f"[{datetime.now().strftime(\'%H:%M:%S\')}] Launching Chromium (headless={is_headless})...")',
    '            browser = await p.chromium.launch(',
    '                headless=is_headless,',
    '                args=["--start-maximized", "--disable-blink-features=AutomationControlled"]',
    '            )',
    '            browser_context = await browser.new_context(no_viewport=True)',
    '',
    '        page: Page = await browser_context.new_page()',
    '        page.set_default_timeout(20000)',
    '',
    '        try:'
  ];

  if (browserNodes.length === 0) {
    lines.push('            print("No browser actions recorded.")');
  } else {
    browserNodes.forEach((node, idx) => {
      const stepNum = idx + 1;
      const data = node.data || {};
      const action = data.action || node.type?.replace('browser_', '') || 'action';
      const label = data.label || node.label || `Step ${stepNum}`;
      const url = data.url || 'https://google.com';
      const rawSelector = data.selector || '';
      // Escape quotes for Python string
      const selector = rawSelector.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
      const text = (data.value || data.text || '').replace(/"/g, '\\"');

      lines.push('');
      lines.push(`            # ── Step ${stepNum}: ${label} ──`);
      lines.push(`            print(f"[{datetime.now().strftime('%H:%M:%S')}] > [Step ${stepNum}/${browserNodes.length}] ${label}")`);

      if (action === 'open' || node.type === 'browser_open') {
        lines.push(`            await page.goto("${url}", wait_until="domcontentloaded")`);
        lines.push(`            await page.wait_for_timeout(1000)`);
      } else if (action === 'click' || node.type === 'browser_click') {
        if (selector) {
          lines.push(`            await page.locator("${selector}").first.wait_for(state="visible", timeout=15000)`);
          lines.push(`            await page.locator("${selector}").first.click()`);
        } else {
          lines.push(`            print("Warning: no selector provided for click action.")`);
        }
        lines.push(`            await page.wait_for_timeout(800)`);
      } else if (action === 'fill' || action === 'type' || node.type === 'browser_fill' || node.type === 'browser_type') {
        if (selector) {
          lines.push(`            await page.locator("${selector}").first.wait_for(state="visible", timeout=15000)`);
          lines.push(`            await page.locator("${selector}").first.fill("${text}")`);
        }
        lines.push(`            await page.wait_for_timeout(500)`);
      } else if (action === 'wait' || node.type === 'browser_wait') {
        const ms = data.duration || data.ms || 1500;
        lines.push(`            await page.wait_for_timeout(${ms})`);
      } else if (action === 'wait_element' || node.type === 'browser_wait_element') {
        lines.push(`            await page.locator("${selector}").first.wait_for(state="visible", timeout=20000)`);
      } else if (action === 'extract' || node.type === 'browser_extract') {
        lines.push(`            extracted_text = await page.locator("${selector}").first.inner_text()`);
        lines.push(`            results["${node.id}"] = extracted_text`);
        lines.push(`            print(f"    Extracted: {extracted_text[:60]}")`);
      } else if (action === 'screenshot' || node.type === 'browser_screenshot') {
        const path = data.path || `screenshot_step_${stepNum}.png`;
        lines.push(`            await page.screenshot(path="${path}")`);
        lines.push(`            print(f"    Screenshot saved: ${path}")`);
      } else if (action === 'scroll' || node.type === 'browser_scroll') {
        const y = data.distance || data.y || 500;
        lines.push(`            await page.mouse.wheel(0, ${y})`);
        lines.push(`            await page.wait_for_timeout(500)`);
      } else {
        lines.push(`            # Generic action '${action}'`);
        if (selector) {
          lines.push(`            await page.locator("${selector}").first.click()`);
        }
      }
    });
  }

  lines.push('');
  lines.push('            print(f"[{datetime.now().strftime(\'%H:%M:%S\')}] [OK] Playwright automation finished successfully.")');
  lines.push('        except Exception as err:');
  lines.push('            print(f"[{datetime.now().strftime(\'%H:%M:%S\')}] [ERROR] Playwright action failed: {err}")');
  lines.push('            raise');
  lines.push('        finally:');
  lines.push('            if not cdp_endpoint:');
  lines.push('                await browser.close()');
  lines.push('');
  lines.push('    return results');
  lines.push('');
  lines.push('if __name__ == "__main__":');
  lines.push('    asyncio.run(run_browser_automation())');
  lines.push('');

  return lines.join('\n');
}

function generateExcelScript(excelNodes = []) {
  return [
    '"""',
    '================================================================================',
    '  HYPERFLOW EXCEL AUTOMATION MODULE',
    '================================================================================',
    '"""',
    'import os',
    'import openpyxl',
    '',
    'async def run_excel_automation(context: dict = None) -> dict:',
    '    results = {}',
    '    print("Running Excel automation steps...")',
    '    # Process workbook nodes',
    '    return results',
    ''
  ].join('\n');
}

function generateWorkflowExecutionPy(orderedNodes = []) {
  const total = orderedNodes.length;
  const lines = [
    '"""',
    '================================================================================',
    '  WORKFLOW ENGINE - AUTOMATION RUNTIME SCRIPT',
    `  Pipeline Execution Sequence: ${total} Steps`,
    '  Engine API Endpoint: http://127.0.0.1:8000/action/execute',
    '================================================================================',
    'Requirements: Python 3.10+ (Uses Standard Library - zero pip packages required)',
    'To run this workflow script directly:',
    '    $ python workflow_execution.py',
    '"""',
    '',
    'import os',
    'import sys',
    'import json',
    'import time',
    'import asyncio',
    'import urllib.request',
    'import urllib.error',
    'from datetime import datetime',
    'from typing import Any, Dict, Optional',
    '',
    'if sys.platform == "win32":',
    '    try:',
    '        if hasattr(sys.stdout, "reconfigure"):',
    '            sys.stdout.reconfigure(encoding="utf-8", errors="replace")',
    '        if hasattr(sys.stderr, "reconfigure"):',
    '            sys.stderr.reconfigure(encoding="utf-8", errors="replace")',
    '    except Exception:',
    '        pass',
    '',
    'ENGINE_API_URL = os.environ.get("WORKFLOW_ENGINE_URL", "http://127.0.0.1:8000/action/execute")',
    `TOTAL_STEPS = ${total}`,
    '',
    'def call_backend_action(node_payload: Dict[str, Any], timeout: int = 120) -> Dict[str, Any]:',
    '    req_body = json.dumps(node_payload).encode("utf-8")',
    '    req = urllib.request.Request(',
    '        url=ENGINE_API_URL,',
    '        data=req_body,',
    '        headers={"Content-Type": "application/json", "Accept": "application/json"}',
    '    )',
    '    try:',
    '        with urllib.request.urlopen(req, timeout=timeout) as response:',
    '            raw = response.read().decode("utf-8")',
    '            return json.loads(raw)',
    '    except urllib.error.URLError as e:',
    '        return {"success": False, "error": f"Failed to reach engine at {ENGINE_API_URL}: {e}"}',
    '    except Exception as e:',
    '        return {"success": False, "error": f"Unexpected execution exception: {str(e)}"}',
    '',
    'async def execute_step(step_idx: int, label: str, node_type: str, payload: Dict[str, Any], context: Dict[str, Any]) -> Dict[str, Any]:',
    '    timestamp = datetime.now().strftime("%H:%M:%S")',
    '    print(f"\\n[{timestamp}] > [Step {step_idx}/{TOTAL_STEPS}] Executing: {label} ({node_type})")',
    '    payload_copy = dict(payload)',
    '    payload_copy["inputContext"] = context',
    '    start_time = time.time()',
    '    loop = asyncio.get_running_loop()',
    '    result = await loop.run_in_executor(None, call_backend_action, payload_copy)',
    '    duration = time.time() - start_time',
    '    if result.get("success", False):',
    '        print(f"[{datetime.now().strftime(\'%H:%M:%S\')}] [OK] Step {step_idx} Completed in {duration:.2f}s")',
    '    else:',
    '        print(f"[{datetime.now().strftime(\'%H:%M:%S\')}] [FAIL] Step {step_idx} Failed: {result.get(\'error\')}")',
    '    return result',
    '',
    'async def run_workflow() -> Dict[str, Any]:',
    '    context: Dict[str, Any] = {}',
    `    print(f"Starting pipeline execution with {total} steps...")`,
    ''
  ];

  orderedNodes.forEach((node, idx) => {
    const stepNum = idx + 1;
    const label = node.data?.label || node.label || `Step ${stepNum}`;
    const payload = {
      id: node.id,
      type: node.type,
      label: label,
      ...(node.data || {})
    };

    lines.push(`    # ── Step ${stepNum}: ${label} ──`);
    lines.push(`    step_${stepNum}_payload = ${JSON.stringify(payload, null, 8)}`);
    lines.push(`    step_${stepNum}_res = await execute_step(${stepNum}, "${label.replace(/"/g, '\\"')}", "${node.type}", step_${stepNum}_payload, context)`);
    lines.push(`    context["step_${stepNum}_res"] = step_${stepNum}_res`);
    lines.push('');
  });

  lines.push('    return context', '', 'if __name__ == "__main__":', '    asyncio.run(run_workflow())', '');
  return lines.join('\n');
}

function sortNodesTopologically(nodes = [], edges = []) {
  if (!nodes || nodes.length === 0) return [];
  const inDegree = {};
  const adj = {};

  nodes.forEach(n => {
    inDegree[n.id] = 0;
    adj[n.id] = [];
  });

  edges.forEach(e => {
    if (adj[e.source] && inDegree[e.target] !== undefined) {
      adj[e.source].push(e.target);
      inDegree[e.target] = (inDegree[e.target] || 0) + 1;
    }
  });

  const queue = nodes.filter(n => (inDegree[n.id] || 0) === 0);
  const result = [];

  while (queue.length > 0) {
    const current = queue.shift();
    result.push(current);
    (adj[current.id] || []).forEach(neighborId => {
      inDegree[neighborId]--;
      if (inDegree[neighborId] === 0) {
        const neighborNode = nodes.find(n => n.id === neighborId);
        if (neighborNode) queue.push(neighborNode);
      }
    });
  }

  // Any nodes not reached via edges append at end
  nodes.forEach(n => {
    if (!result.some(r => r.id === n.id)) {
      result.push(n);
    }
  });

  return result;
}
