"""
WorkflowEngine Automated Setup Script
Installs dependencies for all server components:
1. Python Core Backend (pip dependencies, Playwright browsers)
2. Node.js Backend Server (npm install)
3. React Vite AgentDashboard (npm install)
4. Java Spring Boot Services (Checks JDK 21+ & builds Maven jars if needed)
"""

import sys
import os
import shutil
import subprocess

def run_step(title, cmd, cwd=None, check=True):
    print(f"\n{'='*60}")
    print(f"[*] {title}")
    if cwd:
        print(f"    Working Dir: {cwd}")
    print(f"    Command: {cmd}")
    print(f"{'='*60}")
    
    try:
        res = subprocess.run(cmd, cwd=cwd, shell=True, check=check)
        if res.returncode == 0:
            print(f"[OK] {title} succeeded.")
        else:
            print(f"[WARN] {title} returned code {res.returncode}.")
        return res.returncode == 0
    except Exception as e:
        print(f"[ERROR] {title} failed: {e}")
        if check:
            raise
        return False

def find_java_exe():
    """Finds a compatible Java executable (prefers Java 21+)."""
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
    
    # Try finding version for each candidate
    for exe in candidates:
        try:
            out = subprocess.check_output(f'"{exe}" -version', stderr=subprocess.STDOUT, shell=True, text=True)
            if any(v in out for v in ["21.", "22.", "23.", "25.", "27."]):
                return exe
        except Exception:
            pass

    # Check system PATH java
    system_java = shutil.which("java")
    if system_java:
        try:
            out = subprocess.check_output(f'"{system_java}" -version', stderr=subprocess.STDOUT, shell=True, text=True)
            if any(v in out for v in ["21.", "22.", "23.", "25.", "27."]):
                return system_java
        except Exception:
            pass
            
    if candidates:
        return candidates[0]
    return system_java or "java"

def main():
    root_dir = os.path.dirname(os.path.abspath(__file__))
    python_exe = sys.executable
    print(f"Starting Setup for WorkflowEngine...")
    print(f"Root: {root_dir}")
    print(f"Current Python: {python_exe} ({sys.version.split()[0]})\n")

    # 1. Core Python Dependencies
    print("\n--- [1/4] Setting up Python Core dependencies ---")
    core_dir = os.path.join(root_dir, "Core")
    integrations_req = os.path.join(core_dir, "Integrations", "requirements.txt")
    
    # Essential packages for Core execution
    core_pkgs = [
        "fastapi",
        "uvicorn[standard]",
        "requests",
        "python-dotenv",
        "pydantic",
        "psutil",
        "pywinauto",
        "pyautogui",
        "playwright",
        "websockets",
        "aiohttp",
        "openpyxl",
        "pandas"
    ]
    run_step("Installing Core Python libraries", f'"{python_exe}" -m pip install {" ".join(core_pkgs)}', cwd=root_dir)
    
    if os.path.exists(integrations_req):
        run_step("Installing Integrations requirements.txt", f'"{python_exe}" -m pip install -r "{integrations_req}"', cwd=core_dir, check=False)
    
    # Install playwright browsers
    run_step("Installing Playwright browser binaries", f'"{python_exe}" -m playwright install chromium', cwd=root_dir, check=False)

    # 2. Node.js Backend
    print("\n--- [2/4] Setting up Node.js Orchestrator Backend ---")
    backend_dir = os.path.join(root_dir, "Backend")
    if os.path.exists(backend_dir):
        run_step("Installing Backend npm packages", "npm install", cwd=backend_dir)

    # 3. React Vite AgentDashboard
    print("\n--- [3/4] Setting up React AgentDashboard ---")
    dashboard_dir = os.path.join(root_dir, "AgentDashboard")
    if os.path.exists(dashboard_dir):
        run_step("Installing AgentDashboard npm packages", "npm install", cwd=dashboard_dir)

    # 4. Java Services Check & Configuration
    print("\n--- [4/4] Verifying Java & Access Control Services ---")
    java_exe = find_java_exe()
    print(f"Detected Java: {java_exe}")
    
    auth_jar = os.path.join(root_dir, "AccessControlService", "AuthServer", "target", "auth-server-1.0.0.jar")
    license_jar = os.path.join(root_dir, "AccessControlService", "LicenseClient", "target", "license-client-1.0.0.jar")
    
    if os.path.exists(auth_jar) and os.path.exists(license_jar):
        print("[OK] Pre-compiled Java JARs found for AuthServer and LicenseClient.")
    else:
        print("[WARN] Java JARs missing. Attempting Maven build...")
        mvn = shutil.which("mvn")
        if mvn:
            run_step("Building AuthServer with Maven", "mvn clean package -DskipTests", cwd=os.path.join(root_dir, "AccessControlService", "AuthServer"), check=False)
            run_step("Building LicenseClient with Maven", "mvn clean package -DskipTests", cwd=os.path.join(root_dir, "AccessControlService", "LicenseClient"), check=False)
        else:
            print("[WARN] Maven (mvn) not found in PATH. Please install Maven or ensure target JARs exist.")

    print(f"\n{'='*60}")
    print(" WorkflowEngine Setup Completed!")
    print(" You can now launch all servers by running:")
    print("   python super.py")
    print(f"{'='*60}\n")

if __name__ == "__main__":
    main()
