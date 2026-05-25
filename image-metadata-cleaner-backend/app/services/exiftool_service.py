import json
import shutil
import subprocess
from pathlib import Path
from typing import Any, Dict, List

from fastapi import HTTPException
from PIL import ExifTags, Image
from PIL.PngImagePlugin import PngInfo

from app.core.config import LOCAL_EXIFTOOL_PATH

EXIF_TAGS_BY_NAME = {name: tag_id for tag_id, name in ExifTags.TAGS.items()}
PNG_BINARY_INFO_KEYS = {
    "icc_profile",
    "exif",
    "dpi",
    "gamma",
    "chromaticity",
    "transparency",
    "aspect",
    "srgb",
}


def find_exiftool() -> str | None:
    local_candidates = [
        LOCAL_EXIFTOOL_PATH,
        LOCAL_EXIFTOOL_PATH.with_name("exiftool(-k).exe"),
    ]
    for candidate in local_candidates:
        if candidate.exists():
            return str(candidate)

    for name in ("exiftool", "exiftool.exe", "exiftool(-k).exe"):
        found = shutil.which(name)
        if found:
            return found
    return None


def resolve_exiftool() -> str:
    found = find_exiftool()
    if found:
        return found
    raise HTTPException(
        status_code=500,
        detail="未找到 ExifTool。请安装 ExifTool，或将 exiftool.exe 放到项目根目录。",
    )


def run_exiftool(args: List[str]) -> subprocess.CompletedProcess:
    exe = resolve_exiftool()
    try:
        return subprocess.run(
            [exe, *args],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            check=False,
        )
    except FileNotFoundError as exc:
        raise HTTPException(status_code=500, detail="ExifTool 执行失败，请检查安装路径。") from exc


def stringify_metadata_value(value: Any) -> str:
    if value is None:
        return ""
    if isinstance(value, bytes):
        return ""
    if isinstance(value, (list, tuple)):
        return ", ".join([str(item) for item in value])
    if isinstance(value, dict):
        return json.dumps(value, ensure_ascii=False)
    return str(value)


def read_metadata_with_pillow(path: Path) -> Dict[str, str]:
    try:
        with Image.open(path) as image:
            metadata: Dict[str, str] = {}
            exif = image.getexif()
            for tag_id, value in exif.items():
                field = ExifTags.TAGS.get(tag_id, str(tag_id))
                text_value = stringify_metadata_value(value)
                if text_value:
                    metadata[f"EXIF:{field}"] = text_value

            group = (image.format or path.suffix.replace(".", "") or "Image").upper()
            for key, value in image.info.items():
                if key in PNG_BINARY_INFO_KEYS:
                    continue
                text_value = stringify_metadata_value(value)
                if text_value:
                    metadata[f"{group}:{key}"] = text_value
            return metadata
    except Exception:
        return {}


def build_pnginfo(metadata: Dict[str, Any], removed_keys: set[str]) -> PngInfo | None:
    pnginfo = PngInfo()
    count = 0
    for key, value in metadata.items():
        if key in PNG_BINARY_INFO_KEYS or key in removed_keys:
            continue
        text_value = stringify_metadata_value(value)
        if not text_value:
            continue
        pnginfo.add_text(key, text_value)
        count += 1
    return pnginfo if count else None


def save_image_without_metadata(path: Path, remove_tag_ids: set[str] | None = None) -> None:
    remove_tag_ids = remove_tag_ids or set()
    strip_all_metadata = not remove_tag_ids

    try:
        with Image.open(path) as image:
            image.load()
            output = image.copy()
            fmt = (image.format or path.suffix.replace(".", "") or "PNG").upper()
            save_kwargs: Dict[str, Any] = {}

            if fmt == "PNG":
                remove_png_keys = {
                    tag_id.split(":", 1)[1]
                    for tag_id in remove_tag_ids
                    if tag_id.startswith("PNG:")
                }
                pnginfo = None if strip_all_metadata else build_pnginfo(image.info, remove_png_keys)
                if pnginfo is not None:
                    save_kwargs["pnginfo"] = pnginfo
            else:
                exif = image.getexif()
                if remove_tag_ids:
                    for tag_id in remove_tag_ids:
                        if not tag_id.startswith("EXIF:"):
                            continue
                        field = tag_id.split(":", 1)[1]
                        exif_id = EXIF_TAGS_BY_NAME.get(field)
                        if exif_id is not None and exif_id in exif:
                            del exif[exif_id]
                else:
                    exif.clear()

                if len(exif) > 0:
                    save_kwargs["exif"] = exif.tobytes()

            icc_profile = image.info.get("icc_profile")
            if icc_profile:
                save_kwargs["icc_profile"] = icc_profile

            if fmt in {"JPEG", "JPG"} and output.mode not in {"RGB", "L"}:
                output = output.convert("RGB")

            temp_path = path.with_name(f"{path.stem}.tmp{path.suffix}")
            output.save(temp_path, format=fmt, **save_kwargs)
            temp_path.replace(path)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"图片元数据清理失败：{exc}") from exc


def read_metadata(path: Path) -> Dict:
    if find_exiftool():
        result = run_exiftool([
            "-j",
            "-G1",
            "-a",
            "-s",
            str(path),
        ])
        if result.returncode != 0:
            raise HTTPException(status_code=500, detail=f"读取元信息失败：{result.stderr.strip() or result.stdout.strip()}")
        try:
            payload = json.loads(result.stdout)
        except json.JSONDecodeError as exc:
            raise HTTPException(status_code=500, detail="ExifTool 返回结果无法解析。") from exc
        if not payload:
            return {}
        return payload[0]

    return read_metadata_with_pillow(path)


def clean_all_metadata(path: Path) -> None:
    if find_exiftool():
        result = run_exiftool([
            "-overwrite_original",
            "-all=",
            str(path),
        ])
        if result.returncode != 0:
            raise HTTPException(status_code=500, detail=f"清理元信息失败：{result.stderr.strip() or result.stdout.strip()}")
        return

    save_image_without_metadata(path)


def clean_tags(path: Path, tag_ids: List[str]) -> None:
    if not tag_ids:
        return

    if find_exiftool():
        args = ["-overwrite_original"]
        seen_tags: set[str] = set()
        for tag_id in tag_ids:
            cleaned = normalize_tag_for_write(tag_id)
            if cleaned and cleaned not in seen_tags:
                args.append(f"-{cleaned}=")
                seen_tags.add(cleaned)
        args.append(str(path))

        result = run_exiftool(args)
        if result.returncode != 0:
            raise HTTPException(status_code=500, detail=f"清理指定元信息失败：{result.stderr.strip() or result.stdout.strip()}")
        return

    save_image_without_metadata(path, remove_tag_ids={tag_id for tag_id in tag_ids if normalize_tag_for_write(tag_id)})


def normalize_tag_for_write(tag_id: str) -> str:
    value = tag_id.strip()
    if not value:
        return ""

    if ":" in value:
        group, field = value.split(":", 1)
        if group in {"CBOR", "JUMBF"}:
            return "JUMBF:All"
        if group == "Jpeg2000" and field.startswith("C2PA"):
            return "JUMBF:All"

    allowed_chars = set("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:_-")
    if any(ch not in allowed_chars for ch in value):
        return ""
    return value


def delete_scope_for_tag(tag_id: str) -> str:
    normalized = normalize_tag_for_write(tag_id)
    if normalized and normalized != tag_id:
        return "container"
    return "field"
