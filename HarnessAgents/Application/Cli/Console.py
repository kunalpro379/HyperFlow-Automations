from __future__ import annotations

import sys
import threading
import time
from typing import Callable

_BRAILLE = "⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏"
_DOTS = "⣾⣽⣻⢿⡿⣟⣯⣷"
_PULSE = "○◔◑◕●◕◑◔"
_BOUNCE = "⠁⠂⠄⡀⢀⠠⠐⠈"
_ORBIT = "◐◓◑◒"
_WAVE = "▁▂▃▄▅▆▇█▇▆▅▄▃▂"
_BLOCKS = "▖▘▝▗"
_ASCII = "|/-\\"

# "auto" morphs through these sets every few frames
_AUTO_SETS = ["braille", "orbit", "pulse", "wave"]

_C = {
    "reset": "0", "bold": "1", "dim": "2", "italic": "3", "underline": "4",
    "red": "31", "green": "32", "yellow": "33", "blue": "34",
    "magenta": "35", "cyan": "36", "gray": "90",
    "bold_red": "1;31", "bold_green": "1;32", "bold_yellow": "1;33",
    "bold_blue": "1;34", "bold_magenta": "1;35", "bold_cyan": "1;36",
    "orange": "38;5;208", "pink": "38;5;204", "purple": "38;5;141",
    "teal": "38;5;30", "gold": "38;5;220", "violet": "38;5;99",
    "bold_orange": "1;38;5;208", "bold_pink": "1;38;5;204",
    "bold_purple": "1;38;5;141", "bold_teal": "1;38;5;30",
    "bold_gold": "1;38;5;220",
}

# signature hyperflow palette — Indian tricolor brand
C_CYAN = "#22d3ee"
C_BLUE = "#3b82f6"
C_VIOLET = "#8b5cf6"
C_PINK = "#ec4899"
C_GOLD = "#fbbf24"
C_GREEN = "#34d399"
C_RED = "#f87171"

# tricolor
C_SAFFRON = "#ff9933"
C_SAFFRON_HI = "#ffc966"
C_INDIA_WHITE = "#f8fafc"
C_SLATE = "#94a3b8"
C_INDIA_GREEN = "#16a34a"
C_INDIA_GREEN_HI = "#4ade80"
C_INDIA_GREEN_LO = "#15803d"
C_CHAKRA = "#2563eb"

_FRAMES = {"braille": _BRAILLE, "dots": _DOTS, "pulse": _PULSE,
           "bounce": _BOUNCE, "orbit": _ORBIT, "wave": _WAVE,
           "blocks": _BLOCKS, "ascii": _ASCII, "auto": "auto"}


def _hex_rgb(hex_color: str) -> tuple[int, int, int]:
    h = hex_color.lstrip("#")
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    return int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)


def _lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t


def _hex_lerp(c1: str, c2: str, t: float) -> str:
    r1, g1, b1 = _hex_rgb(c1)
    r2, g2, b2 = _hex_rgb(c2)
    return (f"#{int(_lerp(r1, r2, t)):02x}{int(_lerp(g1, g2, t)):02x}"
            f"{int(_lerp(b1, b2, t)):02x}")


def gradient_colors(text: str, c1: str, c2: str) -> list[str]:
    """Per-character truecolor codes interpolating c1 -> c2."""
    r1, g1, b1 = _hex_rgb(c1)
    r2, g2, b2 = _hex_rgb(c2)
    n = max(len(text) - 1, 1)
    out = []
    for i, ch in enumerate(text):
        t = i / n
        r, g, b = int(_lerp(r1, r2, t)), int(_lerp(g1, g2, t)), int(_lerp(b1, b2, t))
        out.append(f"\x1b[38;2;{r};{g};{b}m{ch}")
    return out


def gradient_text(text: str, c1: str, c2: str, enabled: bool = True) -> str:
    if not enabled or not text:
        return text
    return "".join(gradient_colors(text, c1, c2)) + "\x1b[0m"


def rainbow_text(text: str, enabled: bool = True) -> str:
    """Cycle through the hyperflow palette across the string."""
    if not enabled or not text:
        return text
    palette = [C_CYAN, C_BLUE, C_VIOLET, C_PINK, C_GOLD, C_GREEN]
    out = []
    for i, ch in enumerate(text):
        c = palette[(i * len(palette)) // max(len(text), 1) % len(palette)]
        r, g, b = _hex_rgb(c)
        out.append(f"\x1b[38;2;{r};{g};{b}m{ch}")
    return "".join(out) + "\x1b[0m"


class Console:
    def __init__(self, file=None) -> None:
        self.file = file or sys.stdout
        try:
            self.file.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass
        self.color = bool(getattr(self.file, "isatty", lambda: False)())
        if self.color and sys.platform == "win32":
            try:
                import ctypes
                ctypes.windll.kernel32.SetConsoleMode(
                    ctypes.windll.kernel32.GetStdHandle(-11), 7)
            except Exception:
                pass

    # ---------- primitives ----------

    def paint(self, style: str, text: str) -> str:
        if not self.color:
            return text
        if style.startswith("#"):
            r, g, b = _hex_rgb(style)
            return f"\x1b[38;2;{r};{g};{b}m{text}\x1b[0m"
        return f"\x1b[{_C.get(style, style)}m{text}\x1b[0m"

    def gradient(self, text: str, c1: str = C_CYAN, c2: str = C_VIOLET) -> str:
        return gradient_text(text, c1, c2, self.color)

    def rainbow(self, text: str) -> str:
        return rainbow_text(text, self.color)

    def line(self, text: str = "") -> None:
        print(text, file=self.file, flush=True)

    def dim(self, text: str) -> None:
        self.line(self.paint("dim", text))

    def rule(self, char: str = "─", width: int = 60) -> None:
        self.line(self.tricolor(char * width, width))

    def tricolor(self, text: str, width: int | None = None) -> str:
        """Saffron | white | green segments — the flag bar."""
        if not self.color or not text:
            return text
        n = width or len(text)
        third = max(1, n // 3)
        segs = [(C_SAFFRON, C_SAFFRON_HI, third),
                (C_INDIA_WHITE, C_SLATE, n - 2 * third),
                (C_INDIA_GREEN, C_INDIA_GREEN_HI, third)]
        out, pos = [], 0
        for c1, c2, ln in segs:
            piece = text[pos:pos + ln]
            out.extend(gradient_colors(piece, c1, c2))
            pos += ln
        return "".join(out) + "\x1b[0m"

    # ---------- badges & chips ----------

    def badge(self, label: str, style: str = "bold_cyan") -> str:
        chip = f" {label} "
        if not self.color:
            return f"[{label}]"
        return self.paint(style, "⟦") + self.paint(style, chip) \
            + self.paint(style, "⟧")

    def chip(self, label: str, fg: str = C_CYAN, bg: str = "#1e293b") -> str:
        if not self.color:
            return f"[{label}]"
        r, g, b = _hex_rgb(fg)
        br, bg_, bb = _hex_rgb(bg)
        return (f"\x1b[38;2;{r};{g};{b}m\x1b[48;2;{br};{bg_};{bb}m"
                f" {label} \x1b[0m")

    # ---------- animated output ----------

    def _type_gradient(self, text: str, c1: str, c2: str,
                       cps: float = 1600) -> None:
        """Reveal a line char-by-char, each char in its gradient color."""
        if not self.color:
            self.line(text)
            return
        cols = gradient_colors(text, c1, c2)
        delay = 1.0 / cps
        for code in cols:
            self.file.write(code)
            self.file.flush()
            time.sleep(delay * 8)  # ~200 cps effective — art feels alive, not slow
        self.file.write("\x1b[0m\n")
        self.file.flush()

    def _sweep_rule(self, width: int = 60) -> None:
        """Draw the tricolor rule left-to-right like a scanline."""
        if not self.color:
            self.line("─" * width)
            return
        third = max(1, width // 3)
        cols = (gradient_colors("─" * third, C_SAFFRON, C_SAFFRON_HI)
                + gradient_colors("─" * (width - 2 * third), C_INDIA_WHITE, C_SLATE)
                + gradient_colors("─" * third, C_INDIA_GREEN, C_INDIA_GREEN_HI))
        for i in range(0, width, 4):
            chunk = "".join(cols[i:i + 4])
            self.file.write("\x1b[2K" + chunk if i == 0 else chunk)
            self.file.flush()
            time.sleep(0.012)
        self.file.write("\x1b[0m\n")
        self.file.flush()

    def banner(self, art: str, animate: bool = True) -> None:
        lines = art.strip("\n").splitlines()
        # tricolor bands: saffron lines -> white lines -> green lines
        n = len(lines)
        palette = []
        for i in range(n):
            band = i / max(n - 1, 1)
            if band < 0.4:
                t = band / 0.4
                c1 = _hex_lerp(C_SAFFRON, C_SAFFRON_HI, t)
                c2 = _hex_lerp("#ffd9a0", C_SAFFRON, t)
            elif band < 0.65:
                c1, c2 = C_INDIA_WHITE, C_SLATE
            else:
                t = (band - 0.65) / 0.35
                c1 = _hex_lerp(C_INDIA_GREEN_HI, C_INDIA_GREEN, t)
                c2 = _hex_lerp(C_INDIA_GREEN, C_INDIA_GREEN_LO, t)
            palette.append((c1, c2))
        reveal = animate and self.color
        for i, line in enumerate(lines):
            c1, c2 = palette[i]
            if reveal:
                self._type_gradient(line, c1, c2)
            else:
                self.line(gradient_text(line, c1, c2, self.color))
        self._sweep_rule(60)

    def heading(self, text: str) -> None:
        arrow = self.paint(C_SAFFRON, "▸") if self.color else "▸"
        label = gradient_text(text, C_INDIA_WHITE, C_SLATE, self.color)
        self.line("  " + arrow + " " + label)

    def section(self, title: str) -> None:
        bar = (gradient_text("─" * 46, "#1e293b", "#0f172a", self.color)
               if self.color else "─" * 46)
        self.line()
        self.line(bar)
        self.line("  " + self.paint("bold",
                  gradient_text(title, C_SAFFRON, C_GOLD, self.color))
                  + "  " + self.paint("dim", "─" * max(4, 44 - len(title))))
        self.line(bar)

    def typewrite(self, text: str, cps: int = 500) -> None:
        """Stream text character-by-character. Instant when piped."""
        if not self.color or cps <= 0:
            self.line(text)
            return
        delay = 1.0 / cps
        out = self.file
        for ch in text:
            out.write(ch)
            out.flush()
            if ch != "\n":
                time.sleep(delay)
        self.line()

    def stream(self, text: str) -> None:
        """Typewriter for assistant output; instant for non-tty."""
        if not getattr(self.file, "isatty", lambda: False)():
            self.line(text)
            return
        self.typewrite(text, cps=700)

    # ---------- status ----------

    def kv(self, key: str, value: str) -> None:
        self.line(f"  {self.paint('dim', key + ':')} {value}")

    def ok(self, text: str) -> None:
        self.line(self.paint(C_GREEN, "✓") + f" {text}")

    def warn(self, text: str) -> None:
        self.line(self.paint(C_GOLD, "!") + f" {text}")

    def fail(self, text: str) -> None:
        self.line(self.paint(C_RED, "✗") + f" {text}")

    def info(self, text: str) -> None:
        self.line(self.paint("cyan", "·") + f" {text}")

    def panel(self, title: str, rows: list[tuple[str, str]],
              accent: str = C_CYAN) -> None:
        body = [f" {k:<18}{v}" for k, v in rows]
        width = max(len(title) + 4, *(len(r) for r in body)) + 4
        bar = "─" * width
        if self.color:
            edge = gradient_text("│", accent, C_VIOLET, True)
            tl = gradient_text("┌", accent, C_VIOLET, True)
            tr = gradient_text("┐", accent, C_VIOLET, True)
            bl = gradient_text("└", accent, C_VIOLET, True)
            br = gradient_text("┘", accent, C_VIOLET, True)
            ml = gradient_text("├", accent, C_VIOLET, True)
            mr = gradient_text("┤", accent, C_VIOLET, True)
            hz = gradient_text(bar, accent, C_VIOLET, True)
        else:
            edge, tl, tr, bl, br, ml, mr = "│", "┌", "┐", "└", "┘", "├", "┤"
            hz = bar
        self.line(tl + hz + tr)
        self.line(edge + " " + self.paint("bold", self.gradient(title))
                  .ljust(width - 2) + " " + edge)
        self.line(ml + hz + mr)
        for r in body:
            self.line(edge + r.ljust(width - 2) + " " + edge)
        self.line(bl + hz + br)

    def progress(self, label: str, ratio: float, width: int = 28) -> str:
        ratio = max(0.0, min(1.0, ratio))
        filled = int(ratio * width)
        bar = "█" * filled + "░" * (width - filled)
        pct = f"{ratio * 100:5.1f}%"
        if self.color:
            bar = gradient_text(bar[:filled], C_SAFFRON, C_SAFFRON_HI, True) \
                + gradient_text(bar[filled:], "#1e293b", "#0f172a", True)
            return f"{self.paint('dim', label + ' ')}{bar} {self.paint('dim', pct)}"
        return f"{label} {bar} {pct}"

    def steps(self, current: int, total: int, label: str = "") -> str:
        dots = []
        for i in range(total):
            if i < current:
                dots.append(self.paint(C_INDIA_GREEN, "●"))
            elif i == current:
                dots.append(self.paint(C_SAFFRON, "◉"))
            else:
                dots.append(self.paint("dim", "○"))
        suffix = f" {self.paint('dim', label)}" if label else ""
        return " ".join(dots) + suffix

    def farewell(self) -> None:
        text = "hyperflow session ended"
        if self.color:
            self.line()
            pairs = [(C_SAFFRON, C_SAFFRON_HI), (C_INDIA_WHITE, C_SLATE),
                     (C_INDIA_GREEN, C_INDIA_GREEN_HI),
                     (C_SAFFRON, C_SAFFRON_HI)]
            out = self.file
            for k, (c1, c2) in enumerate(pairs):
                out.write("\r\x1b[2K  "
                          + gradient_text(text, c1, c2, True))
                out.flush()
                time.sleep(0.09 if k < len(pairs) - 1 else 0.0)
            out.write("\n")
            out.flush()
            self.line("  " + self.paint("dim", "see you next run ✦"))
        else:
            self.line(text)


class Spinner:
    _active: list["Spinner"] = []

    def __init__(self, label: str, file=None, min_time: float = 0.0,
                 style: str = C_CYAN, frames: str = "auto",
                 hue_cycle: bool = True) -> None:
        self.label = label
        self.style = style
        self.frames_name = frames if frames in _FRAMES else "auto"
        self.hue_cycle = hue_cycle and bool(getattr(file or sys.stdout, "isatty",
                                                    lambda: False)())
        self.file = file or sys.stdout
        self.min_time = min_time
        self._stop = threading.Event()
        self._pause = threading.Event()
        self._thread: threading.Thread | None = None
        self._t0 = 0.0
        self._i = 0
        self.result: str | None = None
        self._console = Console(self.file)

    def pause(self) -> None:
        self._pause.set()

    def resume(self) -> None:
        self._pause.clear()

    _PALETTE = [C_SAFFRON, C_INDIA_GREEN, C_CHAKRA]

    def _frame_color(self, i: int) -> str:
        if not self.hue_cycle:
            return self.style
        return self._PALETTE[i % len(self._PALETTE)]

    def _flow_label(self, offset: int) -> str:
        """Premium static gradient — no rainbow."""
        if not self._console.color:
            return self.label
        return gradient_text(self.label, C_INDIA_WHITE, C_SLATE, True)

    @staticmethod
    def _fmt_elapsed(s: float) -> str:
        return f"{int(s // 60)}:{s % 60:04.1f}" if s >= 60 else f"{s:.1f}s"

    def _run(self) -> None:
        if not self._console.color:
            sets = [_ASCII]
        elif self.frames_name == "auto":
            sets = [_FRAMES[n] for n in _AUTO_SETS]
        else:
            sets = [_FRAMES[self.frames_name]]
        set_i = 0
        while not self._stop.is_set():
            if self._pause.is_set():
                self._stop.wait(0.05)
                continue
            frames = sets[set_i]
            frame = frames[self._i % len(frames)]
            elapsed = time.monotonic() - self._t0
            if self._console.color:
                f = self._console.paint(self._frame_color(self._i), frame)
                label = self._flow_label(self._i)
            else:
                f = frame
                label = self.label
            dots = "." * (self._i % 4)
            tail = self._console.paint(
                "dim", f" {dots} ({self._fmt_elapsed(elapsed)})")
            sys.stdout.write(f"\r\x1b[2K{f} {label}{tail}")
            sys.stdout.flush()
            self._i += 1
            if len(sets) > 1 and self._i % 14 == 0:
                set_i = (set_i + 1) % len(sets)
            self._stop.wait(0.07)

    def __enter__(self) -> "Spinner":
        self._t0 = time.monotonic()
        self._thread = threading.Thread(target=self._run, daemon=True)
        self._thread.start()
        Spinner._active.append(self)
        return self

    def __exit__(self, *exc) -> None:
        self._stop.set()
        if self in Spinner._active:
            Spinner._active.remove(self)
        if self._thread:
            self._thread.join(timeout=0.5)
        remaining = self.min_time - (time.monotonic() - self._t0)
        if remaining > 0:
            time.sleep(remaining)
        sys.stdout.write("\r\x1b[2K")
        sys.stdout.flush()
        if self.result:
            print(self.result, file=self.file, flush=True)

    def done(self, text: str | None = None) -> None:
        if text is not None:
            self.result = text
        elif self._console.color:
            self.result = (self._console.paint(C_INDIA_GREEN, "✓") + " "
                           + self._console.gradient(self.label, C_INDIA_GREEN,
                                                    C_INDIA_GREEN_HI))
        else:
            self.result = "✓ " + self.label


def pause_spinners() -> None:
    for sp in list(Spinner._active):
        sp.pause()


def resume_spinners() -> None:
    for sp in list(Spinner._active):
        sp.resume()


_TOOL_STYLES = [
    ("mcp_agent-browser", "#ec4899", "browser"),
    ("mcp_aspose", "#fbbf24", "excel"),
    ("mcp_", "#22d3ee", "mcp"),
    ("read_file", C_BLUE, "file"), ("write_file", C_BLUE, "file"),
    ("edit_file", C_BLUE, "file"), ("apply_patch", C_BLUE, "file"),
    ("list_dir", C_BLUE, "file"), ("find_files", C_BLUE, "file"),
    ("search", C_BLUE, "file"), ("find_symbol", C_BLUE, "file"),
    ("repo_map", C_BLUE, "file"),
    ("run_tests", C_GOLD, "verify"), ("run_linter", C_GOLD, "verify"),
    ("run_typecheck", C_GOLD, "verify"), ("build", C_GOLD, "verify"),
    ("shell", C_GOLD, "shell"), ("run_command", C_GOLD, "shell"),
    ("remember", C_GREEN, "memory"), ("recall", C_GREEN, "memory"),
    ("past_runs", C_GREEN, "memory"),
    ("update_plan", C_VIOLET, "plan"),
    ("delegate", C_PINK, "agent"),
]


def _tool_style(name: str) -> tuple[str, str]:
    n = name.lower()
    for prefix, color, kind in _TOOL_STYLES:
        if n.startswith(prefix):
            return color, kind
    return C_CYAN, "tool"


def event_printer(console: Console) -> Callable:
    def print_event(ev) -> None:
        d = ev.data
        if ev.type == "ToolCall":
            name = str(d.get("name"))
            color, kind = _tool_style(name)
            args = ", ".join(f"{k}={str(v)[:48]}" for k, v in
                             (d.get("arguments") or {}).items())
            console.line("  " + console.gradient("▸", color, C_VIOLET)
                         + " " + console.chip(kind, color)
                         + " " + console.paint("bold", name)
                         + console.paint("dim", f"  {args}"))
        elif ev.type == "ToolResult":
            name = str(d.get("name"))
            color, _ = _tool_style(name)
            head = (d.get("content") or "").strip().splitlines()
            head = head[0][:110] if head else ""
            if d.get("is_error"):
                mark = console.paint(C_RED, "◂")
                tail = console.paint("dim", head)
            else:
                mark = console.paint(color, "◂")
                tail = console.paint("dim", head)
            console.line("  " + mark + " " + console.paint("dim", name)
                         + " " + tail)
        elif ev.type == "ModelResponse":
            n = len(d.get("tool_calls") or [])
            text = (d.get("text") or "").strip().splitlines()
            snippet = text[0][:90] if text else ""
            if n:
                console.dim(f"    {console.paint(C_VIOLET, '✦')} "
                            f"{n} tool call(s)" + (f" · {snippet}" if snippet else ""))
            elif snippet:
                console.dim(f"    {console.paint(C_CYAN, '·')} {snippet}")
        elif ev.type == "Compaction":
            console.warn(f"  compacted {d.get('dropped_messages')} messages "
                         f"({d.get('tokens_before')} → {d.get('tokens_after')} tok)")
        elif ev.type == "Approval" and not d.get("allowed"):
            console.warn(f"  denied {d.get('name')} ({d.get('risk')}): {d.get('reason')}")
        elif ev.type == "Error":
            console.fail(f"  {d.get('kind')}: {d.get('message')}")
        elif ev.type == "Final":
            status = str(d.get("status"))
            color = C_GREEN if status == "done" else C_RED
            console.line("  " + console.paint(color, "■") + " "
                         + console.paint("bold", f"run {status}")
                         + console.paint("dim", f"  ({d.get('steps', '?')} steps)"))
    return print_event
