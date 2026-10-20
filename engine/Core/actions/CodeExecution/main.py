import subprocess
import tempfile
import os

class CodeExecutionActionRegistry:
    @staticmethod
    def execute_action(node_data: dict) -> dict:
        node_type = node_data.get("type")
        code = node_data.get("code", "")
        
        try:
            if node_type == "script_py":
                return CodeExecutionActionRegistry.run_python(code)
            elif node_type == "script_js":
                return CodeExecutionActionRegistry.run_js(code)
            elif node_type == "script_vbs":
                return CodeExecutionActionRegistry.run_vbs(code)
            elif node_type == "run_exe":
                exe_path = node_data.get("exePath", "")
                args = node_data.get("exeArgs", "")
                return CodeExecutionActionRegistry.run_exe(exe_path, args)
            elif node_type == "execute_code":
                return CodeExecutionActionRegistry.execute_code_command(node_data.get("command", ""), node_data.get("cwd", ""))
            else:
                return {"error": f"Unknown Code Execution type: {node_type}"}
        except Exception as e:
            return {"error": str(e)}

    @staticmethod
    def execute_code_command(command: str, cwd: str) -> dict:
        if not command: return {"error": "No command provided."}
        try:
            result = subprocess.run(
                command, 
                shell=True, 
                cwd=cwd if cwd else None, 
                capture_output=True, 
                text=True, 
                timeout=60
            )
            if result.returncode != 0:
                return {"error": result.stderr or result.stdout or f"Process exited with code {result.returncode}"}
            return {"success": True, "output": result.stdout or "Command executed successfully without output."}
        except subprocess.TimeoutExpired:
            return {"error": "Execution timed out."}
        except Exception as e:
            return {"error": str(e)}

    @staticmethod
    def run_python(code: str) -> dict:
        if not code: return {"error": "No Python code provided."}
        try:
            # Execute safely in a separate process
            with tempfile.NamedTemporaryFile(mode='w', suffix='.py', delete=False) as f:
                f.write(code)
                temp_name = f.name
                
            result = subprocess.run(["python", temp_name], capture_output=True, text=True, timeout=30)
            os.remove(temp_name)
            
            if result.returncode != 0:
                return {"error": result.stderr}
            return {"success": True, "output": result.stdout}
        except subprocess.TimeoutExpired:
            return {"error": "Execution timed out."}
        except Exception as e:
            return {"error": str(e)}

    @staticmethod
    def run_js(code: str) -> dict:
        if not code: return {"error": "No JavaScript code provided."}
        try:
            with tempfile.NamedTemporaryFile(mode='w', suffix='.js', delete=False) as f:
                f.write(code)
                temp_name = f.name
                
            result = subprocess.run(["node", temp_name], capture_output=True, text=True, timeout=30)
            os.remove(temp_name)
            
            if result.returncode != 0:
                return {"error": result.stderr}
            return {"success": True, "output": result.stdout}
        except subprocess.TimeoutExpired:
            return {"error": "Execution timed out."}
        except Exception as e:
            return {"error": f"Execution failed. Ensure NodeJS is installed. Details: {str(e)}"}

    @staticmethod
    def run_vbs(code: str) -> dict:
        if not code: return {"error": "No VBScript code provided."}
        try:
            with tempfile.NamedTemporaryFile(mode='w', suffix='.vbs', delete=False) as f:
                f.write(code)
                temp_name = f.name
                
            result = subprocess.run(["cscript", "//nologo", temp_name], capture_output=True, text=True, timeout=30)
            os.remove(temp_name)
            
            if result.returncode != 0:
                return {"error": result.stderr}
            return {"success": True, "output": result.stdout}
        except subprocess.TimeoutExpired:
            return {"error": "Execution timed out."}
        except Exception as e:
            return {"error": str(e)}

    @staticmethod
    def run_exe(exe_path: str, args: str) -> dict:
        if not exe_path: return {"error": "No executable path provided."}
        try:
            command = [exe_path]
            if args:
                # Basic arg split, could use shlex in real scenarios
                command.extend(args.split())
                
            result = subprocess.run(command, capture_output=True, text=True, timeout=60)
            
            if result.returncode != 0:
                return {"error": result.stderr or f"Process exited with code {result.returncode}"}
            return {"success": True, "output": result.stdout}
        except subprocess.TimeoutExpired:
            return {"error": "Execution timed out."}
        except Exception as e:
            return {"error": str(e)}
