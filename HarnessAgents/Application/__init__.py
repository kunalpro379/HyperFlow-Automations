from .Env import load_env

load_env()

from .main import main

__all__ = ["load_env", "main"]
