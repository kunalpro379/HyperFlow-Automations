"""
Hyperflow Service & Agent Logger
================================
Color-coded, premium service status reporting for super.py and HarnessAgents
Webserver (server.py).

- Terminal: per-service colored status lines + a live service matrix.
- Files   : Logs/<YYYY-MM-DD>/<Portal>/<service>.log  (append-only, timestamped)
- Errors  : always written to file AND printed to terminal in red.
"""
from __future__ import annotations

import datetime
import os
import sys
import threading
import traceback
from pathlib import Path
from typing import Any, Dict, Optional

ROOT = Path(__file__).resolve().parent
LOGS_ROOT = ROOT / "Logger"

_USE_COLOR = sys.stdout.isatty() and os.environ.get("NO_COLOR") is None


class _C:
    RESET = "\033[0m"
    BOLD = "\033[1m"
    DIM = "\033[2m"
    CYAN = "\033[96m"
    GREEN = "\033[92m"
    YELLOW = "\033[93m"
    BLUE = "\033[94m"
    MAGENTA = "\033[95m"
    RED = "\033[91m"
    WHITE = "\033[97m"
    GRAY = "\033[90m"
    ORANGE = "\033[38;5;208m"


def _paint(text: str, *codes: str) -> str:
    if not _USE_COLOR or not codes:
        return text
    return "".join(codes) + text + _C.RESET


def _today() -> str:
    return datetime.date.today().isoformat()


def _slug(name: str) -> str:
    return "".join(c if c.isalnum() else "-" for c in name.lower()).strip("-")


_lock = threading.Lock()
_services: Dict[str, Dict[str, Any]] = {}

# Per-service accent colors (no emojis, ANSI only)
_SERVICE_COLOR = {
    "CoreBackend": _C.CYAN,
    "NodeBackend": _C.GREEN,
    "HarnessAgentServer": _C.MAGENTA,
    "HarnessConnector": _C.MAGENTA,
    "AuthServer": _C.BLUE,
    "LicenseClient": _C.ORANGE,
    "ElementPickerExtension": _C.YELLOW,
    "DesktopStudio": _C.WHITE,
    "System": _C.GRAY,
}

_STATE_COLOR = {
    "STARTING": _C.YELLOW,
    "READY": _C.GREEN,
    "RUNNING": _C.CYAN,
    "WARN": _C.YELLOW,
    "ERROR": _C.RED,
    "STOPPED": _C.GRAY,
    "SKIPPED": _C.DIM,
}


def _log_path(portal: str, service: str) -> Path:
    d = LOGS_ROOT / _today() / portal
    d.mkdir(parents=True, exist_ok=True)
    return d / f"{_slug(service)}.log"


def _write_file(portal: str, service: str, level: str, message: str) -> None:
    try:
        ts = datetime.datetime.now().strftime("%H:%M:%S.%f")[:-3]
        line = f"{ts} [{level:<7}] {message}\n"
        with open(_log_path(portal, service), "a", encoding="utf-8") as f:
            f.write(line)
    except Exception:
        pass


def _print(line: str) -> None:
    try:
        print(line, flush=True)
    except Exception:
        pass


def register(name: str, tech: str = "", portal: Optional[str] = None,
             color: Optional[str] = None) -> "ServiceLog":
    """Register (or fetch) a service and return its logger handle."""
    with _lock:
        if name not in _services:
            _services[name] = {
                "tech": tech,
                "portal": portal or name,
                "color": color or _SERVICE_COLOR.get(name, _C.WHITE),
                "state": "STARTING",
                "port": None,
                "detail": "",
            }
        else:
            if tech:
                _services[name]["tech"] = tech
            if portal:
                _services[name]["portal"] = portal
            if color:
                _services[name]["color"] = color
    return ServiceLog(name)


class ServiceLog:
    """Per-service colored logger writing to terminal + Logs/<date>/<portal>/."""

    def __init__(self, name: str):
        self.name = name

    @property
    def _meta(self) -> Dict[str, Any]:
        return _services.get(self.name, {"tech": "", "portal": self.name,
                                         "color": _C.WHITE, "state": "?",
                                         "port": None, "detail": ""})

    def _emit(self, level: str, message: str, color: Optional[str] = None,
              file_level: Optional[str] = None) -> None:
        meta = self._meta
        col = color or _STATE_COLOR.get(level, meta["color"])
        tag = _paint(f"[{self.name}]", meta["color"], _C.BOLD)
        msg = _paint(str(message), col) if color else str(message)
        _print(f"{tag} {msg}")
        _write_file(meta["portal"], self.name, file_level or level, str(message))

    def _set_state(self, state: str, detail: str = "", port: Optional[int] = None) -> None:
        with _lock:
            meta = _services.setdefault(self.name, {"tech": "", "portal": self.name,
                                                    "color": _C.WHITE, "state": state,
                                                    "port": None, "detail": ""})
            meta["state"] = state
            if detail:
                meta["detail"] = detail
            if port is not None:
                meta["port"] = port

    # ---- lifecycle -----------------------------------------------------
    def starting(self, detail: str = "") -> None:
        self._set_state("STARTING", detail)
        self._emit("STARTING", f"starting{(' — ' + detail) if detail else ''}")

    def ready(self, port: Optional[int] = None, detail: str = "") -> None:
        self._set_state("READY", detail, port)
        suffix = f" on port {port}" if port else ""
        self._emit("READY", f"ready{suffix}{(' — ' + detail) if detail else ''}")

    def running(self, detail: str = "") -> None:
        self._set_state("RUNNING", detail)
        self._emit("RUNNING", detail or "running")

    def warn(self, message: str) -> None:
        self._set_state("WARN")
        self._emit("WARN", f"warning: {message}", file_level="WARN")

    def error(self, message: str, exc: Optional[BaseException] = None) -> None:
        self._set_state("ERROR")
        self._emit("ERROR", f"error: {message}", file_level="ERROR")
        if exc is not None:
            tb = "".join(traceback.format_exception(type(exc), exc, exc.__traceback__))
            self._emit("ERROR", tb.rstrip(), file_level="ERROR")

    def skipped(self, reason: str = "") -> None:
        self._set_state("SKIPPED", reason)
        self._emit("SKIPPED", f"skipped{(' — ' + reason) if reason else ''}")

    def stopped(self) -> None:
        self._set_state("STOPPED")
        self._emit("STOPPED", "stopped")

    def info(self, message: str) -> None:
        self._emit("INFO", message, color=None, file_level="INFO")

    def line(self, message: str, color: Optional[str] = None) -> None:
        """Raw passthrough line (used by process tee)."""
        meta = self._meta
        tag = _paint(f"[{self.name}]", meta["color"], _C.BOLD)
        body = _paint(message.rstrip("\n"), color) if color else message.rstrip("\n")
        _print(f"{tag} {body}")
        _write_file(meta["portal"], self.name, "OUT", message.rstrip("\n"))


def agent_event(agent_name: str, state: str, detail: str = "",
                service: str = "HarnessAgentServer") -> None:
    """Log an agent lifecycle event (spawn/run/done/fail) under the agent service."""
    svc = register(service)
    state_up = (state or "").upper()
    color = {"RUNNING": _C.GREEN, "DONE": _C.GREEN, "OK": _C.GREEN,
             "STARTING": _C.YELLOW, "QUEUED": _C.YELLOW, "ERROR": _C.RED,
             "FAILED": _C.RED}.get(state_up, svc._meta["color"])
    svc._emit(state_up or "INFO", f"agent '{agent_name}' {state}{(' — ' + detail) if detail else ''}",
              color=color, file_level=state_up or "INFO")


def log_error(context: str, exc: BaseException, portal: str = "System",
              service: str = "System") -> None:
    """Module-level error: file + terminal, always."""
    svc = register(service, tech="", portal=portal)
    svc.error(f"{context}: {exc}", exc=exc)


def board(title: str = "HYPERFLOW SERVICE MATRIX") -> None:
    """Print the premium status board of all registered services."""
    with _lock:
        items = list(_services.items())
    if not items:
        return
    width = max(len(n) for n, _ in items)
    _print("")
    _print(_paint("=" * 72, _C.BOLD))
    _print(_paint(f"  {title}", _C.BOLD, _C.CYAN))
    _print(_paint("=" * 72, _C.BOLD))
    _print(f"  {_paint('SERVICE', _C.BOLD):<{width}}  {'TECH':<22} {'PORT':<6} {'STATE':<9} DETAIL")
    _print(_paint("  " + "-" * 66, _C.DIM))
    for name, meta in items:
        state = meta["state"]
        port = str(meta["port"]) if meta["port"] else "-"
        detail = (meta.get("detail") or "")[:40]
        _print(
            f"  {_paint(name, meta['color'], _C.BOLD):<{width}}  "
            f"{_paint(meta['tech'] or '-', _C.DIM):<22} "
            f"{_paint(port, _C.WHITE):<6} "
            f"{_paint(state, _STATE_COLOR.get(state, _C.WHITE), _C.BOLD):<9} "
            f"{_paint(detail, _C.DIM)}"
        )
    _print(_paint("=" * 72, _C.BOLD))
    _print("")


def mark_all(state: str = "STOPPED") -> None:
    """Set every registered service to the given state (shutdown sweep)."""
    with _lock:
        for meta in _services.values():
            meta["state"] = state


def log_file(portal: str, service: str) -> Path:
    """Return (creating if needed) the log file path for a portal/service."""
    return _log_path(portal, service)


def banner(lines: list[str], color: str = _C.CYAN) -> None:
    for ln in lines:
        _print(_paint(ln, color, _C.BOLD))


def tee_stream(proc, svc: "ServiceLog", err_color: Optional[str] = None) -> None:
    """
    Forward a child process's stdout/stderr to the terminal with the service
    tag and mirror every line into the service log file.
    Must be called after Popen(stdout=PIPE, stderr=STDOUT, text=True).
    """
    def _reader() -> None:
        try:
            for raw in iter(proc.stdout.readline, ""):
                svc.line(raw, color=err_color)
        except Exception:
            pass
        finally:
            try:
                proc.stdout.close()
            except Exception:
                pass

    t = threading.Thread(target=_reader, daemon=True, name=f"log-{svc.name}")
    t.start()
