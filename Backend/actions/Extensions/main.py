import tkinter as tk
from tkinter import messagebox
import json
from datetime import datetime, timezone
import dateutil.parser

class ExtensionsRegistry:
    @staticmethod
    def execute_action(node_data: dict):
        node_type = node_data.get("type")
        
        if node_type == "form_input":
            return ExtensionsRegistry.execute_form_input(node_data)
        elif node_type == "form_selection":
            return ExtensionsRegistry.execute_form_selection(node_data)
        elif node_type == "util_get_datetime":
            return ExtensionsRegistry.execute_get_datetime(node_data)
        elif node_type == "util_format_datetime":
            return ExtensionsRegistry.execute_format_datetime(node_data)
        elif node_type == "util_pdf_to_images":
            return ExtensionsRegistry.execute_pdf_to_images(node_data)
        elif node_type in ("util_excel_to_csv", "util_csv_to_excel", "util_tsv_to_excel", "util_json_to_csv", "util_csv_to_json"):
            return ExtensionsRegistry.execute_file_conversions(node_data)
        elif node_type in ("util_zip_files", "util_unzip_file"):
            return ExtensionsRegistry.execute_zip_operations(node_data)
        elif node_type in ("util_base64_encode", "util_base64_decode"):
            return ExtensionsRegistry.execute_base64(node_data)
        elif node_type.startswith("ds_") or node_type.startswith("logic_") or node_type.startswith("flow_"):
            return ExtensionsRegistry.execute_logic(node_data)
            
        return {"success": False, "error": "Unknown extension action"}

    @staticmethod
    def execute_pdf_to_images(data):
        try:
            import fitz  # PyMuPDF
            import os
        except ImportError:
            return {"success": False, "error": "PyMuPDF not installed. Run: pip install PyMuPDF"}
            
        pdf_path = data.get("pdfPath")
        output_folder = data.get("outputFolder")
        
        if not pdf_path or not output_folder:
            return {"success": False, "error": "Missing pdfPath or outputFolder"}
            
        try:
            os.makedirs(output_folder, exist_ok=True)
            doc = fitz.open(pdf_path)
            images = []
            for page_num in range(len(doc)):
                page = doc.load_page(page_num)
                pix = page.get_pixmap()
                out_path = os.path.join(output_folder, f"page_{page_num + 1}.png")
                pix.save(out_path)
                images.append(out_path)
            return {"success": True, "output": f"Generated {len(images)} images.", "images": images}
        except Exception as e:
            return {"success": False, "error": str(e)}

    @staticmethod
    def execute_file_conversions(data):
        try:
            import pandas as pd
        except ImportError:
            return {"success": False, "error": "pandas not installed. Run: pip install pandas"}
            
        node_type = data.get("type")
        source = data.get("sourcePath")
        dest = data.get("destPath")
        
        if not source or not dest:
            return {"success": False, "error": "Missing sourcePath or destPath"}
            
        try:
            if node_type == "util_excel_to_csv":
                df = pd.read_excel(source)
                df.to_csv(dest, index=False)
            elif node_type == "util_csv_to_excel":
                df = pd.read_csv(source)
                df.to_excel(dest, index=False)
            elif node_type == "util_tsv_to_excel":
                df = pd.read_csv(source, sep='\t')
                df.to_excel(dest, index=False)
            elif node_type == "util_json_to_csv":
                df = pd.read_json(source)
                df.to_csv(dest, index=False)
            elif node_type == "util_csv_to_json":
                df = pd.read_csv(source)
                df.to_json(dest, orient='records', indent=2)
            return {"success": True, "output": f"Successfully converted {source} to {dest}"}
        except Exception as e:
            return {"success": False, "error": str(e)}

    @staticmethod
    def execute_zip_operations(data):
        import shutil
        import os
        node_type = data.get("type")
        
        try:
            if node_type == "util_zip_files":
                source = data.get("sourcePath")
                zip_path = data.get("zipPath")
                if not source or not zip_path:
                    return {"success": False, "error": "Missing sourcePath or zipPath"}
                
                # shutil.make_archive adds .zip automatically if not present in format, but zip_path might have it.
                # Remove .zip from the target path because make_archive appends it.
                base_name = zip_path
                if base_name.endswith('.zip'):
                    base_name = base_name[:-4]
                    
                if os.path.isdir(source):
                    shutil.make_archive(base_name, 'zip', source)
                else:
                    import zipfile
                    with zipfile.ZipFile(zip_path, 'w') as zf:
                        zf.write(source, os.path.basename(source))
                return {"success": True, "output": f"Zipped to {zip_path}"}
                
            elif node_type == "util_unzip_file":
                zip_path = data.get("zipPath")
                extract_to = data.get("extractTo")
                if not zip_path or not extract_to:
                    return {"success": False, "error": "Missing zipPath or extractTo"}
                
                shutil.unpack_archive(zip_path, extract_to)
                return {"success": True, "output": f"Unzipped to {extract_to}"}
        except Exception as e:
            return {"success": False, "error": str(e)}

    @staticmethod
    def execute_base64(data):
        import base64
        node_type = data.get("type")
        ctx = data.get("inputContext", {})
        
        try:
            if node_type == "util_base64_encode":
                text = str(data.get("text", ""))
                if text.startswith("[") and text.endswith("]"):
                    text = str(ctx.get(text[1:-1], text))
                encoded = base64.b64encode(text.encode('utf-8')).decode('utf-8')
                return {"success": True, "output": encoded}
                
            elif node_type == "util_base64_decode":
                b64_text = str(data.get("base64Text", ""))
                if b64_text.startswith("[") and b64_text.endswith("]"):
                    b64_text = str(ctx.get(b64_text[1:-1], b64_text))
                decoded = base64.b64decode(b64_text).decode('utf-8')
                return {"success": True, "output": decoded}
        except Exception as e:
            return {"success": False, "error": str(e)}

    @staticmethod
    def execute_form_input(data):
        import subprocess
        import sys
        title = data.get("title", "Input Form")
        schema_str = data.get("schema", "[]")
        try:
            schema = json.loads(schema_str)
        except:
            schema = []

        script = f"""
import tkinter as tk
import json

schema = {json.dumps(schema)}

root = tk.Tk()
root.title({repr(title)})
root.eval('tk::PlaceWindow . center')
root.attributes('-topmost', True)
root.lift()
root.focus_force()

entries = {{}}
for i, field in enumerate(schema):
    tk.Label(root, text=field.get("label", field.get("name"))).grid(row=i, column=0, padx=10, pady=5)
    ent = tk.Entry(root)
    if field.get("type") == "password":
        ent.config(show="*")
    ent.grid(row=i, column=1, padx=10, pady=5)
    entries[field.get("name")] = ent

def submit():
    result = {{name: ent.get() for name, ent in entries.items()}}
    print(json.dumps(result))
    root.destroy()

tk.Button(root, text="Submit", command=submit).grid(row=len(schema), column=0, columnspan=2, pady=10)
root.mainloop()
"""
        try:
            print("Launching form_input subprocess...")
            result = subprocess.run([sys.executable, "-c", script], capture_output=True, text=True, check=True)
            print("Subprocess finished. Stdout:", result.stdout)
            output = json.loads(result.stdout.strip())
            return {"success": True, "output": output}
        except subprocess.CalledProcessError as e:
            print(f"Subprocess Failed! Stderr: {e.stderr}")
            return {"success": False, "error": e.stderr}
        except Exception as e:
            print(f"Exception: {str(e)}")
            return {"success": False, "error": str(e)}

    @staticmethod
    def execute_form_selection(data):
        import subprocess
        import sys
        prompt = data.get("prompt", "Select an option:")
        options = [o.strip() for o in data.get("options", "").split(",") if o.strip()]
        multiple = str(data.get("multiple")).lower() == 'true'

        script = f"""
import tkinter as tk
import json

options = {json.dumps(options)}
multiple = {multiple}

root = tk.Tk()
root.title("Selection Form")
root.eval('tk::PlaceWindow . center')
root.attributes('-topmost', True)
root.lift()
root.focus_force()
tk.Label(root, text={repr(prompt)}).pack(padx=10, pady=10)

vars = []
if multiple:
    for opt in options:
        var = tk.BooleanVar()
        tk.Checkbutton(root, text=opt, variable=var).pack(anchor='w', padx=10)
        vars.append((opt, var))
else:
    var = tk.StringVar(value=options[0] if options else "")
    for opt in options:
        tk.Radiobutton(root, text=opt, variable=var, value=opt).pack(anchor='w', padx=10)

def submit():
    if multiple:
        res = [opt for (opt, v) in vars if v.get()]
    else:
        res = var.get() if options else None
    print(json.dumps(res))
    root.destroy()

tk.Button(root, text="Submit", command=submit).pack(pady=10)
root.mainloop()
"""
        try:
            print("Launching form_selection subprocess...")
            result = subprocess.run([sys.executable, "-c", script], capture_output=True, text=True, check=True)
            print("Subprocess finished. Stdout:", result.stdout)
            output = json.loads(result.stdout.strip())
            return {"success": True, "output": output}
        except subprocess.CalledProcessError as e:
            print(f"Subprocess Failed! Stderr: {e.stderr}")
            return {"success": False, "error": e.stderr}
        except Exception as e:
            print(f"Exception: {str(e)}")
            return {"success": False, "error": str(e)}

    @staticmethod
    def execute_get_datetime(data):
        fmt = data.get("format", "iso")
        tz = data.get("timezone", "UTC")
        now = datetime.now(timezone.utc) if tz == "UTC" else datetime.now()
        
        if fmt == "iso":
            out = now.isoformat()
        elif fmt == "timestamp":
            out = now.timestamp()
        elif fmt == "custom":
            out = now.strftime(data.get("customFormat", "%Y-%m-%d %H:%M:%S"))
        else:
            out = str(now)
        return {"success": True, "output": out}

    @staticmethod
    def execute_format_datetime(data):
        ctx = data.get("inputContext", {})
        
        # Check if input_date is a variable like [date_var]
        inp_str = str(data.get("input_date", ""))
        if inp_str.startswith("[") and inp_str.endswith("]"):
            var_name = inp_str[1:-1]
            inp_str = str(ctx.get(var_name, inp_str))
            
        in_fmt = data.get("input_format", "")
        out_fmt = data.get("output_format", "%Y-%m-%d %H:%M:%S")
        
        try:
            if in_fmt:
                dt = datetime.strptime(inp_str, in_fmt)
            else:
                dt = dateutil.parser.parse(inp_str)
            out = dt.strftime(out_fmt)
            return {"success": True, "output": out}
        except Exception as e:
            return {"success": False, "error": str(e)}

    @staticmethod
    def execute_logic(data):
        node_type = data.get("type")
        ctx = data.get("inputContext", {})
        
        # List operations
        if node_type == "ds_list":
            op = data.get("operation")
            val = data.get("value")
            if str(val).startswith("[") and str(val).endswith("]"): val = ctx.get(str(val)[1:-1], val)
            idx = data.get("index", 0)
            
            if op == "create": 
                try: initial_list = json.loads(data.get("listData", "[]"))
                except: initial_list = []
                if not isinstance(initial_list, list): initial_list = [initial_list]
                return {"success": True, "output": initial_list}
                
            lst_var_name = data.get("list_var", "").strip("[]")
            lst = ctx.get(lst_var_name, [])
            if not isinstance(lst, list): lst = []
            lst_copy = lst.copy()
            
            if op == "append": lst_copy.append(val); return {"success": True, "output": lst_copy}
            elif op == "insert":
                try: lst_copy.insert(int(idx), val)
                except: pass
                return {"success": True, "output": lst_copy}
            elif op == "remove": 
                if val in lst_copy: lst_copy.remove(val)
                return {"success": True, "output": lst_copy}
            elif op == "pop":
                try: popped = lst_copy.pop()
                except: popped = None
                return {"success": True, "output": popped, "list": lst_copy}
            elif op == "extend":
                other_name = data.get("otherList", "").strip("[]")
                other = ctx.get(other_name, [])
                if isinstance(other, list): lst_copy.extend(other)
                return {"success": True, "output": lst_copy}
            elif op == "clear": return {"success": True, "output": []}
            elif op == "get":
                try: return {"success": True, "output": lst_copy[int(idx)]}
                except: return {"success": False, "error": "Index out of bounds"}
            elif op == "set":
                try: lst_copy[int(idx)] = val
                except: pass
                return {"success": True, "output": lst_copy}
            elif op == "length": return {"success": True, "output": len(lst_copy)}

        if node_type == "ds_dict":
            op = data.get("operation")
            val = data.get("value")
            if str(val).startswith("[") and str(val).endswith("]"): val = ctx.get(str(val)[1:-1], val)
            k = data.get("key")
            
            if op == "create": return {"success": True, "output": {}}
            
            dict_var_name = data.get("dictVar", data.get("dict_var", "")).strip("[]")
            d = ctx.get(dict_var_name, {})
            if not isinstance(d, dict): d = {}
            d_copy = d.copy()
            
            if op == "set": d_copy[k] = val; return {"success": True, "output": d_copy}
            elif op == "get": return {"success": True, "output": d_copy.get(k)}
            elif op == "remove": d_copy.pop(k, None); return {"success": True, "output": d_copy}
            elif op == "has_key": return {"success": True, "output": k in d_copy}
            elif op == "keys": return {"success": True, "output": list(d_copy.keys())}
            elif op == "values": return {"success": True, "output": list(d_copy.values())}
            elif op == "clear": return {"success": True, "output": {}}
            
        if node_type == "ds_string":
            op = data.get("operation")
            inp = data.get("inputStr", "")
            if str(inp).startswith("[") and str(inp).endswith("]"): inp = str(ctx.get(inp[1:-1], inp))
            arg1, arg2 = data.get("arg1", ""), data.get("arg2", "")
            if str(arg1).startswith("[") and str(arg1).endswith("]"): arg1 = str(ctx.get(arg1[1:-1], arg1))
            if str(arg2).startswith("[") and str(arg2).endswith("]"): arg2 = str(ctx.get(arg2[1:-1], arg2))
            
            if op == "concat": return {"success": True, "output": str(inp) + str(arg1)}
            elif op == "substring":
                try: return {"success": True, "output": str(inp)[:int(arg2)]}
                except: return {"success": True, "output": str(inp)}
            elif op == "replace": return {"success": True, "output": str(inp).replace(str(arg1), str(arg2))}
            elif op == "lower": return {"success": True, "output": str(inp).lower()}
            elif op == "upper": return {"success": True, "output": str(inp).upper()}
            elif op == "trim": return {"success": True, "output": str(inp).strip()}
            elif op == "split": return {"success": True, "output": str(inp).split(str(arg1)) if arg1 else list(str(inp))}
            elif op == "join":
                lst = ctx.get(str(data.get("arg1", "")).strip("[]"), [])
                if isinstance(lst, list): return {"success": True, "output": str(inp).join(map(str, lst))}
                return {"success": True, "output": ""}
            elif op == "length": return {"success": True, "output": len(str(inp))}
            elif op == "contains": return {"success": True, "output": str(arg1) in str(inp)}
            elif op == "match":
                import re
                try: return {"success": True, "output": bool(re.search(str(arg1), str(inp)))}
                except: return {"success": False, "error": "Invalid regex"}
                
        if node_type == "ds_set":
            op = data.get("operation")
            if op == "create": return {"success": True, "output": []}
            
            set1_name = data.get("set1", "").strip("[]")
            set2_name = data.get("set2", "").strip("[]")
            s1 = set(ctx.get(set1_name, []) if isinstance(ctx.get(set1_name), list) else [])
            s2 = set(ctx.get(set2_name, []) if isinstance(ctx.get(set2_name), list) else [])
            val = data.get("value")
            
            if op == "add": s1.add(val); return {"success": True, "output": list(s1)}
            elif op == "remove": s1.discard(val); return {"success": True, "output": list(s1)}
            elif op == "has": return {"success": True, "output": val in s1}
            elif op == "union": return {"success": True, "output": list(s1 | s2)}
            elif op == "intersection": return {"success": True, "output": list(s1 & s2)}
            elif op == "difference": return {"success": True, "output": list(s1 - s2)}
            
        if node_type == "ds_stack_queue":
            op = data.get("operation")
            lst_name = data.get("listVar", "").strip("[]")
            lst = ctx.get(lst_name, [])
            if not isinstance(lst, list): lst = []
            lst_copy = lst.copy()
            val = data.get("value")
            if str(val).startswith("[") and str(val).endswith("]"): val = ctx.get(str(val)[1:-1], val)
            
            if op == "push": lst_copy.append(val); return {"success": True, "output": lst_copy}
            elif op == "pop":
                try: popped = lst_copy.pop()
                except: popped = None
                return {"success": True, "output": popped, "list": lst_copy}
            elif op == "unshift": lst_copy.insert(0, val); return {"success": True, "output": lst_copy}
            elif op == "shift":
                try: shifted = lst_copy.pop(0)
                except: shifted = None
                return {"success": True, "output": shifted, "list": lst_copy}
            
        if node_type == "logic_if":
            condition = data.get("condition", "equals")
            var1 = data.get("variable1", "")
            var2 = data.get("variable2", "")
            
            if str(var1).startswith("[") and str(var1).endswith("]"):
                var1 = ctx.get(str(var1)[1:-1], var1)
            if str(var2).startswith("[") and str(var2).endswith("]"):
                var2 = ctx.get(str(var2)[1:-1], var2)
                
            res = False
            if condition == "contains":
                try: res = str(var2) in str(var1) if isinstance(var1, str) else var2 in var1
                except: res = False
            elif condition == "equals":
                res = str(var1) == str(var2)
            elif condition == "greater_than":
                try: res = float(var1) > float(var2)
                except: res = False
                
            # To support orchestrator branching (True/False edges)
            return {"success": True, "output": res, "branch": "True" if res else "False"}
            
        if node_type == "ds_math":
            op = data.get("operation", "add")
            v1 = data.get("operand1", 0)
            v2 = data.get("operand2", 0)
            
            if str(v1).startswith("[") and str(v1).endswith("]"): v1 = ctx.get(str(v1)[1:-1], v1)
            if str(v2).startswith("[") and str(v2).endswith("]"): v2 = ctx.get(str(v2)[1:-1], v2)
            
            try:
                v1, v2 = float(v1), float(v2)
                if op == "add": res = v1 + v2
                elif op == "subtract": res = v1 - v2
                elif op == "multiply": res = v1 * v2
                elif op == "divide": res = v1 / v2 if v2 != 0 else 0
                else: res = 0
            except:
                res = 0
            return {"success": True, "output": res}
            
        if node_type == "logic_compare":
            v1, v2 = str(data.get("val1", "")), str(data.get("val2", ""))
            if v1.startswith("[") and v1.endswith("]"): v1 = ctx.get(v1[1:-1], v1)
            if v2.startswith("[") and v2.endswith("]"): v2 = ctx.get(v2[1:-1], v2)
            op = data.get("operator", "==")
            res = (v1 == v2) if op == "==" else (v1 != v2) if op == "!=" else False
            return {"success": True, "output": res}

        if node_type == "logic_set_var":
            var = data.get("outputVar")
            val = data.get("val")
            if str(val).startswith("[") and str(val).endswith("]"): val = ctx.get(str(val)[1:-1], val)
            return {"success": True, "output": val}

        if node_type in ["logic_and", "logic_or"]:
            c1, c2 = data.get("cond1"), data.get("cond2")
            res1 = ctx.get(c1[1:-1], c1) if str(c1).startswith("[") else c1
            res2 = ctx.get(c2[1:-1], c2) if str(c2).startswith("[") else c2
            try: r1, r2 = bool(res1), bool(res2)
            except: r1, r2 = False, False
            return {"success": True, "output": (r1 and r2) if node_type == "logic_and" else (r1 or r2)}

        if node_type == "logic_not":
            c = data.get("cond")
            res = ctx.get(c[1:-1], c) if str(c).startswith("[") else c
            return {"success": True, "output": not bool(res)}

        if node_type in ["ds_filter", "ds_map", "ds_sort", "ds_unique", "ds_find", "ds_count", "ds_group_by", "ds_merge", "ds_split"]:
            inp = data.get("inputVar", "")
            if inp.startswith("[") and inp.endswith("]"):
                lst = ctx.get(inp[1:-1], [])
            else:
                lst = []
            if not isinstance(lst, list): lst = [lst]
            
            if node_type == "ds_count": return {"success": True, "output": len(lst)}
            elif node_type == "ds_unique": return {"success": True, "output": list(set(lst))}
            elif node_type == "ds_sort": return {"success": True, "output": sorted(lst)}
            
            # For map, filter, etc., we need expression parsing, returning as is for now
            return {"success": True, "output": lst}
            
        if node_type == "flow_wait":
            import time
            delay = int(data.get("duration", 0)) / 1000.0
            if delay > 0: time.sleep(delay)
            return {"success": True, "output": f"Waited {delay}s"}

        if node_type == "logic_switch":
            val = data.get("switchVar", "")
            if str(val).startswith("["): val = ctx.get(val[1:-1], val)
            cases = [c.strip() for c in data.get("cases", "").split(",")]
            branch = val if val in cases else "default"
            return {"success": True, "output": branch, "branch": branch}
            
        if node_type == "logic_for_loop" or node_type == "logic_for_each":
            # Native loops are not supported by the orchestrator DAG yet.
            # We'll just extract the first item so the DAG can proceed for demo purposes.
            target = data.get("targetList", data.get("listVar", ""))
            if isinstance(target, str) and target.startswith("[") and target.endswith("]"):
                target = ctx.get(target[1:-1], target)
                
            try:
                if isinstance(target, list) and len(target) > 0:
                    item = target[0]
                    # Simulate first iteration
                    return {"success": True, "output": {"item": item, "index": 0}}
            except:
                pass
            return {"success": True, "output": {"item": None, "index": 0}}
            
        return {"success": True, "output": "Operation executed"}
