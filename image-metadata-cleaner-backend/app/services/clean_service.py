import json
from typing import Dict, List

from fastapi import HTTPException

from app.db import repository
from app.services.exiftool_service import clean_all_metadata, clean_tags, find_exiftool, read_metadata
from app.services.file_service import build_cleaned_display_name, copy_to_cleaned
from app.services.metadata_mapper import (
    count_sensitive,
    fields_for_preset,
    map_exiftool_metadata,
    summarize_metadata,
)

STATUS_CLEANED = "cleaned"


def clean_image(record: Dict, mode: str, remove_fields: List[str], preset: str | None) -> Dict:
    metadata = repository.load_metadata(record)

    if mode == "preset":
        if not preset:
            raise HTTPException(status_code=400, detail="preset mode requires a preset value.")
        selected_ids = fields_for_preset(metadata, preset)
    else:
        selected_ids = remove_fields

    cleaned_path = copy_to_cleaned(record["original_path"], record["id"], record["original_name"])
    requested_removed_fields: List[Dict] = []

    if mode == "preset" and preset == "all":
        clean_all_metadata(cleaned_path)
    elif not metadata and mode == "preset" and preset == "privacy" and not find_exiftool():
        # Without ExifTool we may not be able to enumerate every privacy field,
        # but we can still strip embedded metadata from common image formats.
        clean_all_metadata(cleaned_path)
    else:
        if not selected_ids:
            raise HTTPException(status_code=400, detail="No metadata fields selected for removal.")

        selected_set = set(selected_ids)
        requested_removed_fields = [item for item in metadata if item["id"] in selected_set and item.get("deletable")]
        if not requested_removed_fields:
            raise HTTPException(status_code=400, detail="Selected fields are not removable or do not exist.")

        clean_tags(cleaned_path, [item["id"] for item in requested_removed_fields])

    raw_after = read_metadata(cleaned_path)
    metadata_after = map_exiftool_metadata(raw_after)
    sensitive_after = count_sensitive(metadata_after)
    remaining_ids = {item["id"] for item in metadata_after}
    removed_fields = [
        item for item in metadata
        if item.get("id") not in remaining_ids and item.get("deletable")
    ]

    if not removed_fields:
        removed_fields = requested_removed_fields

    clean_result = {
        "cleanedFileName": build_cleaned_display_name(record["original_name"]),
        "removedCount": len(removed_fields),
        "removedSummary": summarize_metadata(removed_fields),
        "removedFields": removed_fields,
        "downloadUrl": f"/api/images/{record['id']}/download",
        "cleanedAt": repository.now_iso(),
    }

    repository.update_image(
        record["id"],
        {
            "cleaned_path": str(cleaned_path),
            "metadata_json": json.dumps(metadata_after, ensure_ascii=False),
            "metadata_count": len(metadata_after),
            "sensitive_count": sensitive_after,
            "status": STATUS_CLEANED,
            "clean_result_json": json.dumps(clean_result, ensure_ascii=False),
            "error_message": None,
        },
    )

    return clean_result
