import subprocess
import os
import sys
import socket
import time
import shutil

def is_port_in_use(port):
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.settimeout(0.3)
        return sock.connect_ex(("127.0.0.1", port)) == 0

def wait_for_port(name, port, timeout=60):
    """Block until a service is accepting connections on the given port."""
    print(f"[{name}] Waiting for port {port} to be ready...", flush=True)
    deadline = time.time() + timeout
    while time.time() < deadline:
        if is_port_in_use(port):
            print(f"[{name}] Ready on port {port}.", flush=True)
            return True
        time.sleep(0.5)
    print(f"[{name}] Timed out waiting for port {port}!", flush=True)
    return False
def kill_port_process(port):
    """Finds and forcefully terminates any process listening on the given port on Windows."""
    try:
        output = subprocess.check_output(f"netstat -ano | findstr :{port}", shell=True, text=True, stderr=subprocess.DEVNULL)
        pids = set()
        for line in output.strip().splitlines():
            parts = line.split()
            if len(parts) >= 5 and "LISTENING" in parts[3]:
                pids.add(parts[-1])
        for pid in pids:
            if pid and pid != "0":
                subprocess.run(f"taskkill /F /T /PID {pid}", shell=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        time.sleep(0.5)
    except Exception:
        pass

def start_process(name, cmd, cwd, port=None):
    if port and is_port_in_use(port):
        print(f"[{name}] Port {port} in use; terminating stale process...")
        kill_port_process(port)
        time.sleep(0.5)

    print(f"[{name}] Starting: {cmd} in {cwd}", flush=True)
    return subprocess.Popen(cmd, cwd=cwd, shell=True)

def find_python_exe():
    """Detects best available python executable with dependencies."""
    candidates = [
        sys.executable,
        r"C:\Users\kunal\miniconda3\envs\agents\python.exe",
        r"C:\Users\kunal\miniconda3\python.exe",
        shutil.which("python"),
        shutil.which("py"),
    ]
    for exe in candidates:
        if exe and os.path.exists(exe):
            return exe
    return "python"

def win_argv(argv):
    """Resolve .cmd/.bat shims (npx, electron, bun) so Popen(shell=False) works on Windows."""
    exe = shutil.which(argv[0]) or argv[0]
    if os.name == "nt" and exe.lower().endswith((".cmd", ".bat")):
        return ["cmd", "/c", exe] + argv[1:]
    return [exe] + argv[1:]

def find_java_exe():
    search_dirs = [
        r"C:\Program Files\Eclipse Adoptium",
        r"C:\Program Files\Java",
        r"C:\Program Files\Microsoft",
        r"C:\Program Files\Amazon Corretto",
    ]
    candidates = []
    for s_dir in search_dirs:
        if os.path.exists(s_dir):
            for root, dirs, files in os.walk(s_dir):
                if "java.exe" in files and "bin" in root.lower():
                    exe_path = os.path.join(root, "java.exe")
                    candidates.append(exe_path)
    for exe in candidates:
        try:
            out = subprocess.check_output(f'"{exe}" -version', stderr=subprocess.STDOUT, shell=True, text=True)
            if any(v in out for v in ["21.", "22.", "23.", "25.", "27."]):
                return exe
        except Exception:
            pass
    return candidates[0] if candidates else "java"

if __name__ == "__main__":
    if getattr(sys, 'frozen', False):
        base_dir = os.path.dirname(sys.executable)
    else:
        base_dir = os.path.dirname(os.path.abspath(__file__))
    
    python_exe = find_python_exe()
    java_exe = find_java_exe()
    
    print("=" * 65)
    print("  HYPERFLOW CLIENT & APPLICATION RUNNER (super.py)")
    print(f"  Python: {python_exe}")
    print(f"  Java  : {java_exe}")
    print("=" * 65, flush=True)
    
    processes = []
    
    try:
        # Step 1: Python Core Execution Engine (port 8000)
        # Check both engine/Core and base_dir/Core for portability
        core_dir = os.path.join(base_dir, "engine", "Core")
        if not os.path.isdir(core_dir):
            core_dir = os.path.join(base_dir, "Core")
            
        if os.path.exists(os.path.join(core_dir, "main.py")):
            core_cmd = f'"{python_exe}" main.py'
        else:
            core_cmd = f'"{python_exe}" -m uvicorn main:app --host 0.0.0.0 --port 8000'
            
        process_core = start_process("CoreBackend", core_cmd, core_dir, 8000)
        if process_core:
            processes.append(process_core)
        
        # Block until port 8000 is ready
        if not wait_for_port("CoreBackend", 8000, timeout=120):
            print("[WARN] Python Core took longer than expected to initialize.")
        
        # Step 2: Node.js Orchestrator & Server (port 3000 in services/Backend or Backend)
        backend_dir = os.path.join(base_dir, "services", "Backend")
        if not os.path.isdir(backend_dir):
            backend_dir = os.path.join(base_dir, "Backend")
            
        process_backend = start_process("NodeBackend", "node server.js", backend_dir, 3000)
        if process_backend:
            processes.append(process_backend)
        wait_for_port("NodeBackend", 3000, timeout=30)

        # Step 2b: Harness Agent Service (port 5050 in HarnessAgents)
        harness_dir = os.path.join(base_dir, "HarnessAgents")
        if os.path.exists(os.path.join(harness_dir, "server.py")):
            harness_cmd = f'"{python_exe}" server.py'
            process_connector = start_process("HarnessAgentServer", harness_cmd, harness_dir, 5050)
            if process_connector:
                processes.append(process_connector)
            wait_for_port("HarnessAgentServer", 5050, timeout=30)
        else:
            connector_dir = os.path.join(base_dir, "services", "ConnectorService")
            if os.path.exists(connector_dir):
                connector_cmd = f'"{python_exe}" main.py'
                process_connector = start_process("HarnessConnector", connector_cmd, connector_dir, 5050)
                if process_connector:
                    processes.append(process_connector)
                wait_for_port("HarnessConnector", 5050, timeout=30)
            else:
                print(f"[HarnessAgentServer] Directory not found at {harness_dir}. Skipping.")

        # Step 2c: Central AuthServer (Spring Boot on port 8080)
        auth_server_dir = os.path.join(base_dir, "server", "AuthServer")
        if not os.path.isdir(auth_server_dir):
            auth_server_dir = os.path.join(base_dir, "AuthServer")

        auth_jar = os.path.join(auth_server_dir, "target", "auth-server-1.0.0.jar")
        if os.path.exists(auth_jar):
            java_cmd_auth = f'"{java_exe}" -jar "{auth_jar}"'
            process_auth = start_process("AuthServer", java_cmd_auth, auth_server_dir, 8080)
            if process_auth:
                processes.append(process_auth)
            wait_for_port("AuthServer", 8080, timeout=60)
        else:
            print(f"[AuthServer] JAR not found at {auth_jar}. Skipping.")

        # Step 3: LicenseClient Cache Gateway (Spring Boot on port 8085)
        license_client_dir = os.path.join(base_dir, "services", "LicenseClient")
        if not os.path.isdir(license_client_dir):
            license_client_dir = os.path.join(base_dir, "AccessControlService", "LicenseClient")

        license_jar = os.path.join(license_client_dir, "target", "license-client-1.0.0.jar")
        if os.path.exists(license_jar):
            java_cmd_license = f'"{java_exe}" -jar "{license_jar}"'
            process_license = start_process("LicenseClient", java_cmd_license, license_client_dir, 8085)
            if process_license:
                processes.append(process_license)
            wait_for_port("LicenseClient", 8085, timeout=45)
        else:
            print(f"[LicenseClient] JAR not found at {license_jar}. Skipping.")

        # Step 4: ElementPickerExtension notice
        ext_dir = os.path.join(base_dir, "apps", "ElementPickerExtension")
        if not os.path.isdir(ext_dir):
            ext_dir = os.path.join(base_dir, "ElementPickerExtension")
        print(f"[ElementPickerExtension] Extension directory active at: {ext_dir}")

        # Step 5: Hyperflow Windows Desktop Application (AgentDashboard)
        dashboard_dir = os.path.join(base_dir, "apps", "AgentDashboard")
        if not os.path.isdir(dashboard_dir):
            dashboard_dir = os.path.join(base_dir, "AgentDashboard")

        subprocess.run("taskkill /F /IM electron.exe", shell=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        time.sleep(0.5)

        # Prefer the installed Electron binary and entrypoint. This avoids the
        # Electron npm CLI in broken/cached node_modules installations.
        electron_exe = os.path.join(dashboard_dir, "node_modules", "electron", "dist", "electron.exe")
        if os.path.isfile(electron_exe):
            electron_cmd = [electron_exe, "electron-main.cjs"]
        elif shutil.which("electron"):
            electron_cmd = [shutil.which("electron"), "."]
        elif shutil.which("bun"):
            electron_cmd = [shutil.which("bun"), "run", "electron", "."]
        else:
            electron_cmd = ["npx", "electron", "."]
            
        electron_cmd = win_argv(electron_cmd)
            
        print(f"[*] Launching Hyperflow Windows Desktop Studio: {' '.join(electron_cmd)}")
        process_electron = subprocess.Popen(electron_cmd, cwd=dashboard_dir, shell=False)
        processes.append(process_electron)
        
        # Monitor electron process for immediate crashes
        time.sleep(3)
        if process_electron.poll() is not None:
            print(f"[ERROR] Electron process exited immediately with code: {process_electron.returncode}")
            print("[ERROR] Check electron logs for details. Stopping launch...")
            for p in processes:
                try:
                    p.terminate()
                except Exception:
                    pass
            print("Press Enter to exit...")
            input()
            sys.exit(1)
        
        print("\n[OK] Client & all services launched successfully! Press Ctrl+C anytime to stop all.\n", flush=True)

        while True:
            time.sleep(1)
            
    except KeyboardInterrupt:
        print("\nStopping all services...")
        for p in processes:
            try:
                p.terminate()
                subprocess.run(
                    ["taskkill", "/F", "/T", "/PID", str(p.pid)],
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                    timeout=10,
                    check=False,
                )
            except Exception:
                pass
        print("All services stopped.")
