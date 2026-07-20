"""Launch the Safeguard backend from its own package root on Windows."""
from pathlib import Path
import sys

BACKEND_ROOT = str(Path(__file__).resolve().parent)
if sys.path[0] != BACKEND_ROOT:
    sys.path.insert(0, BACKEND_ROOT)

import uvicorn
from app.main import app

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
