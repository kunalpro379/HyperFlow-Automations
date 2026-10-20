# Windows Desktop Automation Module & Worker Service

A comprehensive Windows Desktop Application Automation Engine & Element Inspector Worker built with **Pywinauto** (UIA / Win32 backends), **PyAutoGUI**, and **FastAPI**.

Allows full UI automation for Windows desktop apps (Notepad, Calculator, Excel, ERP software, custom Win32/WPF/Electron apps, etc.) and provides a real-time Desktop Element Picker.

---

## 🚀 Module Architecture

- **`desktop_automation.py`**: Core automation engine wrapping Pywinauto & PyAutoGUI.
- **`desktop_picker.py`**: Interactive Desktop UI Element Inspector and overlay picker.
- **`worker.py`**: HTTP Worker REST API running on port `8002`.
- **`main.py`**: Node action registry compatible with the Workflow Backend engine.

---

## ⚡ Supported Actions

| Action | Description | Example Payload |
|---|---|---|
| `win_start_app` | Launch `.exe` application | `{"type": "win_start_app", "app_path": "notepad.exe"}` |
| `win_connect_app` | Connect to running window | `{"type": "win_connect_app", "title": "Notepad"}` |
| `win_close_app` | Close or terminate application | `{"type": "win_close_app", "title": "Notepad"}` |
| `win_focus_window` | Bring window to foreground | `{"type": "win_focus_window", "title": "Notepad"}` |
| `win_resize_window` | Maximize/Minimize/Restore/Move window | `{"type": "win_resize_window", "title": "Notepad", "state": "maximize"}` |
| `win_click` | Click control element or coordinates | `{"type": "win_click", "title": "Notepad", "selector": "AutomationId:txtEdit"}` |
| `win_double_click` | Double click element | `{"type": "win_double_click", "selector": "Name:File"}` |
| `win_right_click` | Context menu right click | `{"type": "win_right_click", "selector": "Name:Edit"}` |
| `win_type_text` | Type text into input field | `{"type": "win_type_text", "selector": "AutomationId:txtEdit", "text": "Hello World!"}` |
| `win_send_keys` | Send hotkeys or shortcuts | `{"type": "win_send_keys", "title": "Notepad", "keys": "^s"}` |
| `win_get_text` | Extract text from element/window | `{"type": "win_get_text", "title": "Notepad"}` |
| `win_get_element_info` | Inspect element metadata | `{"type": "win_get_element_info", "selector": "Name:Save"}` |
| `win_wait_element` | Wait for control element to appear | `{"type": "win_wait_element", "selector": "Name:Save", "timeout": 10}` |
| `win_mouse_move` | Move cursor to screen coordinates | `{"type": "win_mouse_move", "x": 500, "y": 400}` |
| `win_mouse_click` | Click cursor at screen coordinates | `{"type": "win_mouse_click", "x": 500, "y": 400}` |
| `win_mouse_drag` | Drag mouse cursor between points | `{"type": "win_mouse_drag", "start_x": 100, "start_y": 100, "end_x": 400, "end_y": 400}` |
| `win_screenshot` | Capture full screen or window screenshot | `{"type": "win_screenshot", "file_path": "screenshot.png"}` |

---

## 🎯 Launching Desktop Element Inspector / Picker

To launch the real-time Desktop Element Inspector:

### 1. Via CLI:
```bash
python -m WindowsAutomation.desktop_picker
```

### 2. Via HTTP Worker Endpoint:
```bash
curl -X POST http://localhost:8002/api/activate-picker
```

When activated, hover over any application on your desktop. A translucent bounding box highlights the element under the cursor. Left-click or press **ENTER** to select it and capture its selector!

---

## 🌐 Running Worker Server

To start the Desktop Worker HTTP server on port 8002:

```bash
python -m WindowsAutomation.worker
```

Or programmatically:
```python
from WindowsAutomation.worker import start_worker_server
start_worker_server(port=8002)
```
