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
    print("  HYPERFLOW UNIFIED WORKFLOW RUNNER (ALL SERVICES)")
    print(f"  Python: {python_exe}")
    print(f"  Java  : {java_exe}")
    print("=" * 65, flush=True)
    
    processes = []
    
    try:
        # Step 1: Python Core Execution Engine (port 8000)
        # Note: WindowsAutomation is built directly into Core and actions registry
        core_dir = os.path.join(base_dir, "Core")
        if not os.path.isdir(core_dir):
            os.makedirs(core_dir, exist_ok=True)
            
        # If main.py was compiled to bytecode or PyArmor, run accordingly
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
        
        # Step 2: Node.js Orchestrator & Server (port 3000 in Backend directory)
        backend_dir = os.path.join(base_dir, "Backend")
        process_backend = start_process("NodeBackend", "node server.js", backend_dir, 3000)
        if process_backend:
            processes.append(process_backend)
        wait_for_port("NodeBackend", 3000, timeout=30)

        # Note: Central AuthServer is deployed on server using Server.py (port 8080)

        # Step 4: LicenseClient Cache Gateway (Spring Boot on port 8085)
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

        # Step 5: ElementPickerExtension & Chrome Session notice
        ext_dir = os.path.join(base_dir, "ElementPickerExtension")
        print(f"[ElementPickerExtension] Extension directory active at: {ext_dir}")
        print("[ElementPickerExtension] Chrome/Edge can load unpacked or auto-connect to port 3000.")

        # Step 6: Hyperflow Windows Desktop Application (AgentDashboard)
        dashboard_dir = os.path.join(base_dir, "AgentDashboard")
        subprocess.run("taskkill /F /IM electron.exe", shell=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        time.sleep(0.5)

        electron_cmd = "bun run electron ." if shutil.which("bun") else "npx electron ."
        print(f"[*] Launching Hyperflow Windows Desktop Studio: {electron_cmd}")
        process_electron = subprocess.Popen(electron_cmd, cwd=dashboard_dir, shell=True)
        processes.append(process_electron)
        
        print("\n[OK] All processes launched successfully! Press Ctrl+C anytime to stop all.\n", flush=True)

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
