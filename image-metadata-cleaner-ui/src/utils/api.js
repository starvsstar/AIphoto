import { mergeDeletedMetadata } from "./metadata";

const API_PREFIX = "/api";

const RAW_STATUS_MAP = new Map([
  ["链鐞?", "unprocessed"],
  ["鏈鐞?", "unprocessed"],
  ["宸叉竻鐞?", "cleaned"],
  ["澶勭悊澶辫触", "failed"],
  ["璇诲彇涓?", "reading"],
  ["娓呯悊涓?", "cleaning"]
]);

function toAbsoluteUrl(path) {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path;
  return path;
}

function normalizeCleanResult(cleanResult) {
  if (!cleanResult) return null;
  return {
    count: cleanResult.removedCount,
    removed: cleanResult.removedFields || [],
    removedSummary: cleanResult.removedSummary || [],
    cleanedAt: cleanResult.cleanedAt || "",
    newFileName: cleanResult.cleanedFileName,
    downloadUrl: toAbsoluteUrl(cleanResult.downloadUrl)
  };
}

function normalizeStatus(status) {
  return RAW_STATUS_MAP.get(status) || status || "unprocessed";
}

export function normalizeImage(item) {
  const cleanResult = normalizeCleanResult(item.cleanResult);
  const metadata = cleanResult?.removed?.length
    ? mergeDeletedMetadata(cleanResult.removed, item.metadata || [], cleanResult.removed)
    : item.metadata || [];

  return {
    id: item.id,
    name: item.fileName,
    url: toAbsoluteUrl(item.previewUrl),
    previewUrl: toAbsoluteUrl(item.previewUrl),
    thumbnailUrl: toAbsoluteUrl(item.thumbnailUrl),
    cleanUrl: toAbsoluteUrl(item.downloadUrl),
    downloadUrl: toAbsoluteUrl(item.downloadUrl),
    format: item.format || "-",
    size: item.sizeText,
    rawSize: item.size,
    dimension: item.dimension,
    metadataCount: item.metadataCount || 0,
    metadataSummary: item.metadataSummary || [],
    metadata,
    sensitiveCount: item.sensitiveCount || 0,
    status: normalizeStatus(item.status),
    cleanResultText: item.cleanResultText || "-",
    cleanResult,
    errorMessage: item.errorMessage || ""
  };
}

async function request(path, options = {}) {
  const response = await fetch(`${API_PREFIX}${path}`, options);
  if (!response.ok) {
    let message = `Request failed: ${response.status}`;
    try {
      const data = await response.json();
      if (data?.detail) {
        message = data.detail;
      }
    } catch {
      // Ignore invalid JSON error responses.
    }
    throw new Error(message);
  }

  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return response.json();
  }
  return response;
}

export async function fetchImageList() {
  const data = await request("/images");
  return data.items.map(normalizeImage);
}

export async function uploadImages(files) {
  const formData = new FormData();
  files.forEach((file) => formData.append("files", file));
  const data = await request("/images/upload", {
    method: "POST",
    body: formData
  });
  return data.items.map(normalizeImage);
}

export async function fetchImageDetail(imageId) {
  const data = await request(`/images/${imageId}`);
  return normalizeImage(data);
}

export async function cleanImage(imageId, payload) {
  const data = await request(`/images/${imageId}/clean`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });
  return {
    count: data.removedCount,
    removed: data.removedFields || [],
    removedSummary: data.removedSummary || [],
    cleanedAt: data.cleanedAt || "",
    newFileName: data.cleanedFileName,
    downloadUrl: toAbsoluteUrl(data.downloadUrl),
    message: data.message || ""
  };
}

export async function removeImage(imageId) {
  return request(`/images/${imageId}`, {
    method: "DELETE"
  });
}
