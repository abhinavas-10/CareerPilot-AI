"""Single-origin entry point for the compiled app and its private API."""

from pathlib import Path

from fastapi.staticfiles import StaticFiles

from .main import app

dist = Path(__file__).resolve().parents[2] / "frontend" / "dist"
app.mount("/", StaticFiles(directory=dist, html=True), name="frontend")
