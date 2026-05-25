export function formatFileSize(bytes) {
  if (!bytes && bytes !== 0) return "-";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

export function getFileFormat(fileName, fileType) {
  const ext = fileName?.split(".").pop()?.toUpperCase();
  if (ext) return ext === "JPEG" ? "JPG" : ext;
  if (fileType) return fileType.split("/").pop()?.toUpperCase() || "-";
  return "-";
}

export function randomFrom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

export function buildCleanFileName(name) {
  const lastDot = name.lastIndexOf(".");
  if (lastDot === -1) return `${name}_clean`;
  return `${name.slice(0, lastDot)}_clean${name.slice(lastDot)}`;
}
