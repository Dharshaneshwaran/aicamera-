"""Bounding-box drawing utilities."""
from PIL import Image, ImageDraw, ImageFont

def annotate(image: Image.Image, detections: list[dict]) -> Image.Image:
    result = image.copy().convert("RGB")
    draw = ImageDraw.Draw(result)
    font = ImageFont.load_default()
    for item in detections:
        box = item["coordinates"]
        coordinates = (box["x1"], box["y1"], box["x2"], box["y2"])
        draw.rectangle(coordinates, outline=(0, 255, 80), width=3)
        caption = f'{item["label"]} {item["confidence"]:.2f}'
        left, top, right, bottom = draw.textbbox((coordinates[0], coordinates[1]), caption, font=font)
        draw.rectangle((left, top, right + 4, bottom + 4), fill=(0, 110, 40))
        draw.text((left + 2, top + 2), caption, fill="white", font=font)
    return result
