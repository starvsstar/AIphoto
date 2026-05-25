import json
from pathlib import Path
from typing import List

from fastapi import APIRouter, File, HTTPException, UploadFile
from fastapi.responses import FileResponse

from app.db import repository
from app.schemas.image import (
    CleanRequest,
    CleanResponse,
    ImageDetailResponse,
    ImageListItem,
    ImageListResponse,
    StoredCleanResult,
    UploadResponse,
)
from app.services.clean_service import clean_image
from app.services.exiftool_service import read_metadata
from app.services.file_service import (
    build_cleaned_display_name,
    get_mime_type,
    remove_file_if_exists,
    save_upload_file,
)
from app.services.metadata_mapper import (
    count_sensitive,
    map_exiftool_metadata,
    summarize_metadata,
)
from app.services.thumbnail_service import create_thumbnail, get_image_size

router = APIRouter(prefix="/images", tags=["images"])

STATUS_UNPROCESSED = "unprocessed"
STATUS_CLEANED = "cleaned"
STATUS_FAILED = "failed"


def size_text(size: int) -> str:
    if size < 1024:
        return f"{size} B"
    if size < 1024 * 1024:
        return f"{size / 1024:.0f} KB"
    return f"{size / 1024 / 1024:.2f} MB"


def dimension_text(width: int | None, height: int | None) -> str:
    if not width or not height:
        return "-"
    return f"{width} × {height}"


def to_list_item(record: dict) -> ImageListItem:
    status = record["status"]
    clean_result = repository.load_clean_result(record)
    download_url = f"/api/images/{record['id']}/download" if record.get("cleaned_path") else None

    if clean_result:
        clean_result_text = f"已删除 {clean_result.get('removedCount', 0)} 项"
    elif status == STATUS_FAILED:
        clean_result_text = record.get("error_message") or "处理失败"
    else:
        clean_result_text = "-"

    return ImageListItem(
        id=record["id"],
        fileName=record["original_name"],
        format=record.get("format"),
        size=record.get("size") or 0,
        sizeText=size_text(record.get("size") or 0),
        dimension=dimension_text(record.get("width"), record.get("height")),
        metadataCount=record.get("metadata_count") or 0,
        sensitiveCount=record.get("sensitive_count") or 0,
        status=status,
        cleanResultText=clean_result_text,
        thumbnailUrl=f"/api/images/{record['id']}/thumbnail",
        previewUrl=f"/api/images/{record['id']}/preview",
        downloadUrl=download_url,
        cleanResult=StoredCleanResult(**clean_result) if clean_result else None,
        errorMessage=record.get("error_message"),
    )


def require_record(image_id: str) -> dict:
    record = repository.get_image(image_id)
    if not record:
        raise HTTPException(status_code=404, detail="Image task not found.")
    return record


@router.post("/upload", response_model=UploadResponse)
async def upload_images(files: List[UploadFile] = File(...)):
    items = []

    for upload_file in files:
        image_id, original_path, size = await save_upload_file(upload_file)

        width, height = get_image_size(original_path)
        thumbnail_path = create_thumbnail(image_id, original_path)
        fmt = Path(original_path).suffix.replace(".", "").upper()
        if fmt == "JPEG":
            fmt = "JPG"

        status = STATUS_UNPROCESSED
        metadata_items = []
        error_message = None

        try:
            raw_metadata = read_metadata(original_path)
            metadata_items = map_exiftool_metadata(raw_metadata)
        except HTTPException as exc:
            status = STATUS_FAILED
            error_message = str(exc.detail)

        record = {
            "id": image_id,
            "original_name": upload_file.filename or original_path.name,
            "original_path": str(original_path),
            "cleaned_path": None,
            "thumbnail_path": str(thumbnail_path) if thumbnail_path else None,
            "format": fmt,
            "mime_type": upload_file.content_type or get_mime_type(original_path),
            "size": size,
            "width": width,
            "height": height,
            "metadata_json": json.dumps(metadata_items, ensure_ascii=False),
            "metadata_count": len(metadata_items),
            "sensitive_count": count_sensitive(metadata_items),
            "status": status,
            "clean_result_json": None,
            "error_message": error_message,
            "created_at": repository.now_iso(),
            "updated_at": repository.now_iso(),
        }
        repository.insert_image(record)
        items.append(to_list_item(record))

    return UploadResponse(items=items)


@router.get("", response_model=ImageListResponse)
def list_images():
    records = repository.list_images()
    return ImageListResponse(items=[to_list_item(record) for record in records])


@router.get("/{image_id}", response_model=ImageDetailResponse)
def get_image_detail(image_id: str):
    record = require_record(image_id)
    metadata = repository.load_metadata(record)
    item = to_list_item(record).model_dump()
    return ImageDetailResponse(
        **item,
        metadataSummary=summarize_metadata(metadata),
        metadata=metadata,
    )


@router.get("/{image_id}/metadata")
def get_image_metadata(image_id: str):
    record = require_record(image_id)
    metadata = repository.load_metadata(record)
    return {
        "id": image_id,
        "metadataSummary": summarize_metadata(metadata),
        "metadata": metadata,
    }


@router.post("/{image_id}/clean", response_model=CleanResponse)
def clean_metadata(image_id: str, payload: CleanRequest):
    record = require_record(image_id)
    if record["status"] == STATUS_FAILED:
        raise HTTPException(status_code=400, detail="Current image failed to read and cannot be cleaned.")

    result = clean_image(
        record=record,
        mode=payload.mode,
        remove_fields=payload.removeFields,
        preset=payload.preset,
    )

    return CleanResponse(
        id=image_id,
        status=STATUS_CLEANED,
        cleanedFileName=result["cleanedFileName"],
        removedCount=result["removedCount"],
        removedSummary=result["removedSummary"],
        removedFields=result["removedFields"],
        downloadUrl=result["downloadUrl"],
        cleanedAt=result.get("cleanedAt"),
        message=f"Cleaned {result['removedCount']} metadata fields.",
    )


@router.get("/{image_id}/download")
def download_cleaned_image(image_id: str):
    record = require_record(image_id)
    cleaned_path = record.get("cleaned_path")
    if not cleaned_path or not Path(cleaned_path).exists():
        raise HTTPException(status_code=404, detail="Cleaned image not found.")

    filename = build_cleaned_display_name(record["original_name"])
    return FileResponse(
        cleaned_path,
        media_type=record.get("mime_type") or "application/octet-stream",
        filename=filename,
    )


@router.get("/{image_id}/thumbnail")
def get_thumbnail(image_id: str):
    record = require_record(image_id)
    path = record.get("thumbnail_path") or record.get("original_path")
    if not path or not Path(path).exists():
        raise HTTPException(status_code=404, detail="Thumbnail not found.")
    return FileResponse(path)


@router.get("/{image_id}/preview")
def get_preview(image_id: str):
    record = require_record(image_id)
    path = record.get("cleaned_path") or record.get("original_path")
    if not path or not Path(path).exists():
        raise HTTPException(status_code=404, detail="Preview image not found.")
    return FileResponse(path)


@router.delete("/{image_id}")
def delete_image(image_id: str):
    record = require_record(image_id)
    remove_file_if_exists(record.get("original_path"))
    remove_file_if_exists(record.get("cleaned_path"))
    remove_file_if_exists(record.get("thumbnail_path"))
    repository.delete_image(image_id)
    return {
        "id": image_id,
        "message": "Image task deleted.",
    }
