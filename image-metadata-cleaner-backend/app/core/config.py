from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[2]

APP_NAME = "图片元信息查看与清理工具后端"
API_PREFIX = "/api"

STORAGE_DIR = BASE_DIR / "storage"
ORIGINALS_DIR = STORAGE_DIR / "originals"
CLEANED_DIR = STORAGE_DIR / "cleaned"
THUMBNAILS_DIR = STORAGE_DIR / "thumbnails"
TMP_DIR = STORAGE_DIR / "tmp"
DB_PATH = STORAGE_DIR / "app.db"

LOCAL_EXIFTOOL_PATH = BASE_DIR / "exiftool.exe"

ALLOWED_IMAGE_EXTENSIONS = {
    ".jpg",
    ".jpeg",
    ".png",
    ".webp",
    ".tif",
    ".tiff",
    ".heic",
    ".heif",
}

ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

for path in [STORAGE_DIR, ORIGINALS_DIR, CLEANED_DIR, THUMBNAILS_DIR, TMP_DIR]:
    path.mkdir(parents=True, exist_ok=True)
