from collections import defaultdict
from typing import Any, Dict, List

from app.schemas.image import MetadataItem, MetadataSummaryItem
from app.services.exiftool_service import delete_scope_for_tag, normalize_tag_for_write

CATEGORY_LABELS = {
    "basic": "基础文件信息",
    "device": "拍摄设备",
    "shooting": "拍摄参数",
    "time": "时间信息",
    "location": "位置信息",
    "software": "软件与编辑",
    "ai": "AI 生成信息",
    "copyright": "版权与描述",
    "raw": "原始数据",
}

SENSITIVE_CATEGORIES = {"location", "device", "time", "ai", "software"}

BASIC_FIELDS = {
    "FileName", "Directory", "FileSize", "FileModifyDate", "FileAccessDate", "FileCreateDate",
    "FilePermissions", "FileType", "FileTypeExtension", "MIMEType", "ExifByteOrder",
    "ImageWidth", "ImageHeight", "ImageSize", "Megapixels", "ColorComponents", "BitDepth"
}

DEVICE_FIELDS = {
    "Make", "Model", "LensModel", "Lens", "LensID", "LensInfo", "SerialNumber",
    "InternalSerialNumber", "CameraSerialNumber", "BodySerialNumber", "DeviceManufacturer",
    "DeviceModel", "UniqueCameraModel"
}

SHOOTING_FIELDS = {
    "ISO", "FNumber", "Aperture", "ApertureValue", "ExposureTime", "ShutterSpeedValue",
    "FocalLength", "FocalLengthIn35mmFormat", "ExposureProgram", "ExposureCompensation",
    "MeteringMode", "WhiteBalance", "Flash", "SceneCaptureType", "ExposureMode"
}

TIME_FIELDS = {
    "DateTimeOriginal", "CreateDate", "ModifyDate", "DateCreated", "TimeCreated",
    "SubSecCreateDate", "SubSecDateTimeOriginal", "SubSecModifyDate", "MediaCreateDate",
    "MediaModifyDate", "TrackCreateDate", "TrackModifyDate"
}

LOCATION_PREFIXES = ("GPS", "Location")
SOFTWARE_FIELDS = {
    "Software", "CreatorTool", "ProcessingSoftware", "HistorySoftwareAgent",
    "Producer", "ApplicationRecordVersion"
}

COPYRIGHT_FIELDS = {
    "Artist", "Author", "By-line", "Creator", "Copyright", "CopyrightNotice",
    "Credit", "Source", "Description", "Caption-Abstract", "Title", "ObjectName",
    "Keywords", "Rights", "UsageTerms"
}

AI_KEYWORDS = [
    "prompt", "negativeprompt", "negative_prompt", "parameters", "seed", "sampler",
    "steps", "cfgscale", "cfg_scale", "model", "workflow", "comfyui", "midjourney",
    "dall-e", "stable", "diffusion", "loras", "controlnet"
]


def classify_field(group: str, field: str, value: Any) -> str:
    normalized = field.replace(" ", "")
    lower = normalized.lower()
    text_value = str(value).lower()

    if normalized in BASIC_FIELDS:
        return "basic"
    if normalized in DEVICE_FIELDS:
        return "device"
    if normalized in SHOOTING_FIELDS:
        return "shooting"
    if normalized in TIME_FIELDS or "date" in lower or "time" in lower:
        return "time"
    if normalized.startswith(LOCATION_PREFIXES) or lower.startswith("gps"):
        return "location"
    if normalized in SOFTWARE_FIELDS:
        return "software"
    if normalized in COPYRIGHT_FIELDS:
        return "copyright"
    if any(keyword in lower for keyword in AI_KEYWORDS) or any(keyword in text_value for keyword in AI_KEYWORDS):
        return "ai"
    if group.lower() in {"file", "system"}:
        return "basic"
    return "raw"


def risk_for(category: str, field: str) -> str:
    lower = field.lower()
    if category == "location":
        return "high"
    if "serial" in lower:
        return "high"
    if category == "ai" and "prompt" in lower:
        return "high"
    if category == "time":
        return "high" if "original" in lower else "medium"
    if category in {"device", "software", "copyright", "ai"}:
        return "medium"
    return "low"


def is_deletable(group: str, field: str, category: str) -> bool:
    if category == "basic":
        return False
    if group.lower() in {"file", "system"}:
        return False
    return True


def split_group_field(raw_key: str) -> tuple[str, str]:
    if ":" in raw_key:
        group, field = raw_key.split(":", 1)
        return group, field
    return "Unknown", raw_key


def stringify_value(value: Any) -> str:
    if value is None:
        return ""
    if isinstance(value, (list, tuple)):
        return ", ".join([str(item) for item in value])
    if isinstance(value, dict):
        return str(value)
    return str(value)


def map_exiftool_metadata(raw: Dict[str, Any]) -> List[Dict[str, Any]]:
    items: List[Dict[str, Any]] = []
    for raw_key, value in raw.items():
        if raw_key == "SourceFile":
            continue
        group, field = split_group_field(raw_key)
        category = classify_field(group, field, value)
        tag_id = f"{group}:{field}"
        delete_target = normalize_tag_for_write(tag_id) or tag_id
        item = MetadataItem(
            id=tag_id,
            group=group,
            field=field,
            label=field,
            value=stringify_value(value),
            category=category,
            categoryLabel=CATEGORY_LABELS.get(category, "原始数据"),
            risk=risk_for(category, field),
            deletable=is_deletable(group, field, category),
            deleteTarget=delete_target,
            deleteScope=delete_scope_for_tag(tag_id),
        )
        items.append(item.model_dump())
    return items


def summarize_metadata(items: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    counter = defaultdict(int)
    for item in items:
        counter[item["category"]] += 1
    order = ["basic", "device", "shooting", "time", "location", "software", "ai", "copyright", "raw"]
    return [
        MetadataSummaryItem(
            category=key,
            label=CATEGORY_LABELS.get(key, key),
            count=counter[key],
        ).model_dump()
        for key in order
        if counter[key] > 0
    ]


def count_sensitive(items: List[Dict[str, Any]]) -> int:
    return sum(
        1 for item in items
        if item.get("category") in SENSITIVE_CATEGORIES and item.get("deletable")
    )


def fields_for_preset(items: List[Dict[str, Any]], preset: str) -> List[str]:
    if preset == "gps":
        categories = {"location"}
    elif preset == "device":
        categories = {"device"}
    elif preset == "time":
        categories = {"time"}
    elif preset == "ai":
        categories = {"ai"}
    elif preset == "privacy":
        categories = {"location", "device", "time", "ai", "software", "copyright"}
    elif preset == "all":
        return [item["id"] for item in items if item.get("deletable")]
    else:
        categories = set()

    return [
        item["id"] for item in items
        if item.get("category") in categories and item.get("deletable")
    ]
