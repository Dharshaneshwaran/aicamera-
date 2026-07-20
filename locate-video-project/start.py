"""Production entry point."""
import uvicorn
from app.core.settings import get_settings

if __name__ == "__main__":
    config = get_settings()
    uvicorn.run("main:app", host=config.host, port=config.port, log_level=config.log_level.lower(), workers=1)
