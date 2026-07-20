"""Prompt normalization and validation."""
import re

def normalize_prompt(prompt: str) -> str:
    value = re.sub(r"\s+", " ", prompt).strip()
    if not value:
        raise ValueError("Prompt is required")
    if len(value) > 500:
        raise ValueError("Prompt must not exceed 500 characters")
    return re.sub(r"^(locate|find|detect)\s+", "", value, flags=re.I).strip()
