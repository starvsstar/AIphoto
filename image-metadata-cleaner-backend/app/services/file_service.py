import mimetypes
import shutil
import uuid
from pathlib import Path
from typing import Tuple

from fastapi import UploadFile, HTTPException

from app.core.config import ALLOWED_IMAGE_EXTENSIONS, ORIGINALS_DIR, CLEANED_DIR


def safe_suffix(filename: str) -> str:
    suffix = Path(filename).suffix.lower()
    if suffix not in ALLOWED_IMAGE_EXTENSIONS:
        raise HTTPException(status_code=400, detail=f"不支持的图片格式：{suffix or '无扩展名'}")
    return suffix


def make_image_id() -> str:
    return f"img_{uuid.uuid4().hex}"


async def save_upload_file(upload_file: UploadFile) -> Tuple[str, Path, int]:
    suffix = safe_suffix(upload_file.filename or "")
    image_id = make_image_id()
    target_path = ORIGINALS_DIR / f"{image_id}{suffix}"

    size = 0
    with target_path.open("wb") as buffer:
        while True:
            chunk = await upload_file.read(1024 * 1024)
            if not chunk:
                break
            size += len(chunk)
            buffer.write(chunk)

    return image_id, target_path, size


def get_mime_type(path: Path) -> str:
    mime, _ = mimetypes.guess_type(path.name)
    return mime or "application/octet-stream"


def copy_to_cleaned(original_path: str, image_id: str, original_name: str) -> Path:
    suffix = Path(original_path).suffix
    target = CLEANED_DIR / f"{image_id}_clean{suffix}"
    shutil.copy2(original_path, target)
    return target


def build_cleaned_display_name(original_name: str) -> str:
    p = Path(original_name)
    if p.suffix:
        return f"{p.stem}_clean{p.suffix}"
    return f"{original_name}_clean"


def remove_file_if_exists(path_value: str | None) -> None:
    if not path_value:
        return
    path = Path(path_value)
    if path.exists() and path.is_file():
        try:
            path.unlink()
        except Exception:
            pass
