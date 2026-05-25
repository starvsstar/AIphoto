import sqlite3
from contextlib import contextmanager
from app.core.config import DB_PATH


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


@contextmanager
def db_session():
    conn = get_connection()
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> None:
    with db_session() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS images (
                id TEXT PRIMARY KEY,
                original_name TEXT NOT NULL,
                original_path TEXT NOT NULL,
                cleaned_path TEXT,
                thumbnail_path TEXT,
                format TEXT,
                mime_type TEXT,
                size INTEGER,
                width INTEGER,
                height INTEGER,
                metadata_json TEXT,
                metadata_count INTEGER DEFAULT 0,
                sensitive_count INTEGER DEFAULT 0,
                status TEXT NOT NULL,
                clean_result_json TEXT,
                error_message TEXT,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );
            """
        )
