from __future__ import annotations

from abc import ABC, abstractmethod
from pathlib import Path, PurePosixPath
from typing import Any

from .Process import ExecResult, Limits, network_wrapper, run_process, scrubbed_env


class Sandbox(ABC):
    name = "sandbox"

    def __init__(self, workspace: Path, limits: Limits | None = None,
                 extra_env: dict[str, str] | None = None):
        self.workspace = Path(workspace).resolve()
        self.limits = limits or Limits()
        self.extra_env = extra_env or {}

    @abstractmethod
    def run(self, command: str, timeout: float | None = None,
            cwd: str = ".") -> ExecResult:
        pass

    def resolve_cwd(self, cwd: str) -> Path:
        root = self.workspace
        full = (root / cwd).resolve() if cwd not in (".", "") else root
        if not full.is_relative_to(root):
            raise ValueError(f"cwd {cwd!r} escapes the workspace")
        return full


class SandboxRegistry:
    _backends: dict[str, type[Sandbox]] = {}

    @classmethod
    def register(cls, kind: str, backend: type[Sandbox]) -> None:
        cls._backends[kind] = backend

    @classmethod
    def create(cls, kind: str, workspace: Path, **kwargs: Any) -> Sandbox:
        if kind not in cls._backends:
            raise ValueError(f"unknown sandbox {kind!r}; available: {', '.join(cls._backends)}")
        return cls._backends[kind](workspace, **kwargs)

    @classmethod
    def kinds(cls) -> list[str]:
        return list(cls._backends)


class LocalSandbox(Sandbox):
    name = "local"

    def __init__(self, workspace: Path, limits: Limits | None = None,
                 extra_env: dict[str, str] | None = None,
                 copy_to_temp: bool = False, shell: str | None = None):
        super().__init__(workspace, limits, extra_env)
        self.shell = shell or ("cmd" if __import__("sys").platform == "win32" else "sh")
        self._temp_dir = None
        if copy_to_temp:
            import tempfile
            self._temp_dir = Path(tempfile.mkdtemp(prefix="harness_ws_"))
            import shutil
            shutil.copytree(self.workspace, self._temp_dir / "ws", dirs_exist_ok=True)
            self.workspace = (self._temp_dir / "ws").resolve()

    @property
    def python(self) -> str:
        import sys
        return sys.executable

    def env(self) -> dict[str, str]:
        return scrubbed_env(self.workspace, network=self.limits.network,
                             extra=self.extra_env)

    def _argv(self, command: str) -> list[str]:
        wrapper = network_wrapper()
        if self.shell == "sh":
            inner = ["/bin/sh", "-c", command]
        else:
            inner = ["cmd", "/c", command]
        return (wrapper or []) + inner

    def run(self, command: str, timeout: float | None = None,
            cwd: str = ".") -> ExecResult:
        workdir = self.resolve_cwd(cwd)
        argv = self._argv(command)
        return run_process(
            argv, cwd=workdir, env=self.env(),
            timeout_s=timeout or self.limits.timeout_s,
            memory_mb=self.limits.memory_mb,
            capture_bytes=self.limits.capture_bytes,
            label=command)


class DockerSandbox(Sandbox):
    name = "docker"

    def __init__(self, workspace: Path, image: str = "python:3.12-slim",
                 limits: Limits | None = None, extra_env: dict[str, str] | None = None,
                 cpus: float = 1.0, pids_limit: int = 256,
                 name_prefix: str = "harness-"):
        super().__init__(workspace, limits, extra_env)
        self.image = image
        self.cpus = cpus
        self.pids_limit = pids_limit
        self.name_prefix = name_prefix

    def docker_argv(self, command: str, cwd: str = ".", name: str | None = None) -> list[str]:
        import os
        import uuid
        lim = self.limits
        root = self.workspace
        rel = self.resolve_cwd(cwd).relative_to(root)
        workdir = PurePosixPath("/workspace") / rel
        argv = ["docker", "run", "--rm", "-i",
                "--name", name or f"{self.name_prefix}{uuid.uuid4().hex[:8]}",
                "--user", f"{os.getuid()}:{os.getgid()}",
                "--network", "bridge" if lim.network else "none",
                "--cpus", str(self.cpus), "--pids-limit", str(self.pids_limit),
                "--security-opt", "no-new-privileges", "--cap-drop", "ALL",
                "-v", f"{root}:/workspace:rw",
                "-w", str(workdir),
                "-e", "HOME=/workspace", "-e", "PYTHONDONTWRITEBYTECODE=1",
                "-e", "PYTHONUNBUFFERED=1"]
        for key, value in self.extra_env.items():
            argv += ["-e", f"{key}={value}"]
        if lim.memory_mb:
            argv += ["--memory", f"{lim.memory_mb}m", "--memory-swap", f"{lim.memory_mb}m"]
        if lim.file_size_mb:
            argv += ["--ulimit", f"fsize={lim.file_size_mb * 2**20}"]
        if lim.open_files:
            argv += ["--ulimit", f"nofile={lim.open_files}"]
        if lim.cpu_s:
            argv += ["--ulimit", f"cpu={lim.cpu_s}:{lim.cpu_s + 5}"]
        return argv + [self.image, "sh", "-c", command]

    def run(self, command: str, timeout: float | None = None,
            cwd: str = ".") -> ExecResult:
        import uuid
        name = f"{self.name_prefix}{uuid.uuid4().hex[:8]}"
        argv = self.docker_argv(command, cwd=cwd, name=name)

        def on_kill() -> None:
            import subprocess
            subprocess.run(["docker", "rm", "-f", name],
                           capture_output=True, timeout=10)

        return run_process(argv, cwd=self.workspace, env={},
                           timeout_s=timeout or self.limits.timeout_s,
                           memory_mb=None,
                           capture_bytes=self.limits.capture_bytes,
                           label=f"docker: {command}", on_kill=on_kill)


SandboxRegistry.register("local", LocalSandbox)
SandboxRegistry.register("docker", DockerSandbox)
