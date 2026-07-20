"""Central logging configuration."""
import logging
from logging.handlers import RotatingFileHandler
from app.core.settings import Settings

def configure_logging(settings: Settings) -> None:
    root = logging.getLogger()
    if root.handlers:
        return
    root.setLevel(settings.log_level.upper())
    formatter = logging.Formatter("%(asctime)s | %(levelname)s | %(name)s | %(message)s")
    console = logging.StreamHandler()
    console.setFormatter(formatter)
    file_handler = RotatingFileHandler(settings.log_dir / "locateanything.log", maxBytes=10_000_000, backupCount=5)
    file_handler.setFormatter(formatter)
    root.addHandler(console)
    root.addHandler(file_handler)
