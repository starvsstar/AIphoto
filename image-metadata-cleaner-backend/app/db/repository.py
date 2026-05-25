import json
from datetime import datetime
from typing import Any, Dict, List, Optional

from app.db.database import db_session


def now_iso() -> str:
    return datetime.now().isoformat(timespec="seconds")


def insert_image(record: Dict[str, Any]) -> None:
    with db_session() as conn:
        conn.execute(
            """
            INSERT INTO images (
                id, original_name, original_path, cleaned_path, thumbnail_path,
                format, mime_type, size, width, height, metadata_json,
                metadata_count, sensitive_count, status, clean_result_json,
                error_message, created_at, updated_at
            ) VALUES (
                :id, :original_name, :original_path, :cleaned_path, :thumbnail_path,
                :format, :mime_type, :size, :width, :height, :metadata_json,
                :metadata_count, :sensitive_count, :status, :clean_result_json,
                :error_message, :created_at, :updated_at
            )
            """,
            record,
        )


def list_images() -> List[Dict[str, Any]]:
    with db_session() as conn:
        rows = conn.execute(
            """
            SELECT * FROM images
            ORDER BY created_at DESC
            """
        ).fetchall()
        return [dict(row) for row in rows]


def get_image(image_id: str) -> Optional[Dict[str, Any]]:
    with db_session() as conn:
        row = conn.execute("SELECT * FROM images WHERE id = ?", (image_id,)).fetchone()
        return dict(row) if row else None


def update_image(image_id: str, updates: Dict[str, Any]) -> None:
    if not updates:
        return
    updates["updated_at"] = now_iso()
    keys = list(updates.keys())
    set_clause = ", ".join([f"{key} = :{key}" for key in keys])
    params = dict(updates)
    params["id"] = image_id
    with db_session() as conn:
        conn.execute(
            f"UPDATE images SET {set_clause} WHERE id = :id",
            params,
        )


def delete_image(image_id: str) -> None:
    with db_session() as conn:
        conn.execute("DELETE FROM images WHERE id = ?", (image_id,))


def load_metadata(record: Dict[str, Any]) -> List[Dict[str, Any]]:
    if not record.get("metadata_json"):
        return []
    try:
        return json.loads(record["metadata_json"])
    except Exception:
        return []


def load_clean_result(record: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    if not record.get("clean_result_json"):
        return None
    try:
        return json.loads(record["clean_result_json"])
    except Exception:
        return None
