from dataclasses import dataclass
from typing import Optional


@dataclass
class ImageRecord:
    id: str
    original_name: str
    original_path: str
    cleaned_path: Optional[str]
    thumbnail_path: Optional[str]
    format: Optional[str]
    mime_type: Optional[str]
    size: int
    width: Optional[int]
    height: Optional[int]
    metadata_json: str
    metadata_count: int
    sensitive_count: int
    status: str
    clean_result_json: Optional[str]
    error_message: Optional[str]
    created_at: str
    updated_at: str
