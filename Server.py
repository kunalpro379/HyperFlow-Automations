"""
Server Runner for Hyperflow AuthServer
Dedicated script to build (if needed) and run only the central AuthServer (Spring Boot) on port 8080.
Can run locally or on a remote deployment server (Windows / Linux).
"""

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

def kill_port_process(port):
    """Kills any process holding the port on Windows or Unix."""
    if os.name == "nt":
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
    else:
        try:
            subprocess.run(f"fuser -k {port}/tcp", shell=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        except Exception:
            pass

def wait_for_port(name, port, timeout=60):
    print(f"[{name}] Waiting for port {port} to be ready...", flush=True)
    deadline = time.time() + timeout
    while time.time() < deadline:
        if is_port_in_use(port):
            print(f"[{name}] Ready and listening on port {port}!", flush=True)
            return True
        time.sleep(0.5)
    print(f"[{name}] Timed out waiting for port {port}!", flush=True)
    return False

def find_java_exe():
    """Detects Java 21+ on Windows or Linux."""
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
                    candidates.append(os.path.join(root, "java.exe"))
    for exe in candidates:
        try:
            out = subprocess.check_output(f'"{exe}" -version', stderr=subprocess.STDOUT, shell=True, text=True)
            if any(v in out for v in ["21.", "22.", "23.", "25.", "27."]):
                return exe
        except Exception:
            pass
    
    system_java = shutil.which("java")
    if system_java:
        return system_java
    return candidates[0] if candidates else "java"

def main():
    base_dir = os.path.dirname(os.path.abspath(__file__))
    auth_dir = os.path.join(base_dir, "AccessControlService", "AuthServer")
    auth_jar = os.path.join(auth_dir, "target", "auth-server-1.0.0.jar")
    java_exe = find_java_exe()

    print("=" * 65)
    print("      HYPERFLOW CENTRAL AUTH-SERVER (PORT 8080)")
    print(f"  Java Executable: {java_exe}")
    print(f"  Working Directory: {auth_dir}")
    print("=" * 65, flush=True)

    # Check if target JAR exists; if not, attempt maven build
    if not os.path.exists(auth_jar):
        print(f"[WARN] auth-server JAR not found at: {auth_jar}")
        mvn = shutil.which("mvn")
        if mvn:
            print("[*] Building AuthServer using Maven...")
            build_res = subprocess.run(f'"{mvn}" clean package -DskipTests', shell=True, cwd=auth_dir)
            if build_res.returncode != 0:
                print("[ERROR] Maven build failed!")
                sys.exit(1)
        else:
            print("[ERROR] Neither prebuilt JAR nor Maven ('mvn') found. Please compile the JAR first.")
            sys.exit(1)

    # Clean port 8080 if already occupied
    if is_port_in_use(8080):
        print("[AuthServer] Port 8080 is in use. Terminating stale process...")
        kill_port_process(8080)
        time.sleep(0.5)

    java_cmd = f'"{java_exe}" -jar "{auth_jar}"'
    print(f"[*] Starting AuthServer: {java_cmd}\n", flush=True)

    proc = subprocess.Popen(java_cmd, cwd=auth_dir, shell=True)

    try:
        wait_for_port("AuthServer", 8080, timeout=60)
        print("\n[OK] AuthServer is active and accepting requests on http://0.0.0.0:8080")
        print("  - POST /api/auth/validate (Token & Trial verification)")
        print("  - GET  /actuator/health   (Health check)")
        print("\nPress Ctrl+C to terminate AuthServer.\n", flush=True)

        while True:
            time.sleep(1)

    except KeyboardInterrupt:
        print("\n[!] Stopping AuthServer...")
        try:
            proc.terminate()
            if os.name == "nt":
                subprocess.run(["taskkill", "/F", "/T", "/PID", str(proc.pid)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        except Exception:
            pass
        print("[OK] AuthServer stopped cleanly.")

if __name__ == "__main__":
    main()
