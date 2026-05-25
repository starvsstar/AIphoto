from typing import List, Optional, Literal, Any
from pydantic import BaseModel, Field


class MetadataItem(BaseModel):
    id: str
    group: str
    field: str
    label: str
    value: str
    category: str
    categoryLabel: str
    risk: Literal["low", "medium", "high"]
    deletable: bool = True
    deleteTarget: Optional[str] = None
    deleteScope: Literal["field", "container"] = "field"


class MetadataSummaryItem(BaseModel):
    category: str
    label: str
    count: int


class RemovedSummaryItem(BaseModel):
    category: str
    label: str
    count: int


class StoredCleanResult(BaseModel):
    cleanedFileName: str
    removedCount: int
    removedSummary: List[RemovedSummaryItem]
    removedFields: List[MetadataItem]
    downloadUrl: str
    cleanedAt: Optional[str] = None


class ImageListItem(BaseModel):
    id: str
    fileName: str
    format: Optional[str]
    size: int
    sizeText: str
    dimension: str
    metadataCount: int
    sensitiveCount: int
    status: str
    cleanResultText: str
    thumbnailUrl: str
    previewUrl: str
    downloadUrl: Optional[str] = None
    cleanResult: Optional[StoredCleanResult] = None
    errorMessage: Optional[str] = None


class ImageListResponse(BaseModel):
    items: List[ImageListItem]


class UploadResponse(BaseModel):
    items: List[ImageListItem]


class ImageDetailResponse(ImageListItem):
    metadataSummary: List[MetadataSummaryItem]
    metadata: List[MetadataItem]


class CleanRequest(BaseModel):
    mode: Literal["selected", "preset"] = "selected"
    removeFields: List[str] = Field(default_factory=list)
    preset: Optional[Literal["gps", "device", "time", "ai", "privacy", "all"]] = None


class CleanResponse(BaseModel):
    id: str
    status: str
    cleanedFileName: str
    removedCount: int
    removedSummary: List[RemovedSummaryItem]
    removedFields: List[MetadataItem]
    downloadUrl: str
    cleanedAt: Optional[str] = None
    message: str


class ErrorResponse(BaseModel):
    detail: str
