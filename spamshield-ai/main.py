"""Vercel WSGI entrypoint for the existing Flask API."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent / "backend"))
from backend.app import app  # noqa: E402,F401
