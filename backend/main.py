"""Development entrypoint for Uvicorn.

The application lives in ``app.main``; this shim keeps ``uvicorn main:app``
working when the command is run from the backend directory.
"""

from app.main import app

__all__ = ["app"]