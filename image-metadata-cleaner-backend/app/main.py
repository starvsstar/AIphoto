from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.images import router as images_router
from app.core.config import ALLOWED_ORIGINS, API_PREFIX, APP_NAME
from app.db.database import init_db

app = FastAPI(
    title=APP_NAME,
    version="1.0.0",
    description="用于读取、展示和清理图片元信息的本地后端服务。",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup():
    init_db()


@app.get("/")
def health_check():
    return {
        "name": APP_NAME,
        "status": "ok",
        "docs": "/docs",
    }


app.include_router(images_router, prefix=API_PREFIX)
