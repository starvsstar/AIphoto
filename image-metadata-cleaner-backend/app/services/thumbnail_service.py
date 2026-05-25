from pathlib import Path
from typing import Optional, Tuple

from PIL import Image, ImageOps

from app.core.config import THUMBNAILS_DIR


def get_image_size(path: Path) -> Tuple[Optional[int], Optional[int]]:
    try:
        with Image.open(path) as img:
            return img.size
    except Exception:
        return None, None


def create_thumbnail(image_id: str, source_path: Path) -> Optional[Path]:
    try:
        with Image.open(source_path) as img:
            img = ImageOps.exif_transpose(img)
            img.thumbnail((360, 240))
            target = THUMBNAILS_DIR / f"{image_id}.jpg"
            if img.mode not in ("RGB", "L"):
                img = img.convert("RGB")
            img.save(target, "JPEG", quality=86)
            return target
    except Exception:
        return None
