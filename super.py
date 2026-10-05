import subprocess
import os
import time

def start_process(name, cmd, cwd):
    print(f"[{name}] Starting: {cmd} in {cwd}")
    return subprocess.Popen(cmd, cwd=cwd, shell=True)

if __name__ == "__main__":
    base_dir = os.path.dirname(os.path.abspath(__file__))
    
    processes = []
    
    try:
        # 1. Python Backend
        backend_dir = os.path.join(base_dir, "Backend")
        processes.append(start_process("Backend", "python main.py", backend_dir))
        
        # 2. Node JS SSE Server
        server_dir = os.path.join(base_dir, "Server")
        processes.append(start_process("Server", "node server.js", server_dir))
        
        # 3. React Vite Dashboard
        dashboard_dir = os.path.join(base_dir, "AgentDashboard")
        processes.append(start_process("Dashboard", "npm run dev", dashboard_dir))
        
        print("\n=======================================================")
        print("=== All Workflow Agent Services Started Successfully! ===")
        print("   - Dashboard: http://localhost:5173")
        print("   - SSE Server: http://localhost:3000")
        print("   - Python Backend: http://localhost:8000")
        print("=======================================================\n")
        print("Press Ctrl+C to stop all services.")
        
        while True:
            time.sleep(1)
            
    except KeyboardInterrupt:
        print("\nStopping all services...")
        for p in processes:
            try:
                # Terminate the cmd shell
                p.terminate()
                # On Windows, we should also try taskkill to ensure child processes are killed
                os.system(f"taskkill /F /T /PID {p.pid} >nul 2>&1")
            except Exception:
                pass
        print("All services stopped.")
