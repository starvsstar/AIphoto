import { STATUS } from "../constants/status";
import { buildMetadata } from "./metadata";
import { formatFileSize, getFileFormat, randomFrom, buildCleanFileName } from "./format";
import { sensitiveCategoryKeys } from "../constants/categories";

export function createImageItem(file) {
  const url = URL.createObjectURL(file);
  const metadata = buildMetadata(file);
  const sensitiveCount = metadata.filter((item) => sensitiveCategoryKeys.includes(item.category) && item.deletable).length;

  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    file,
    name: file.name,
    url,
    cleanUrl: "",
    format: getFileFormat(file.name, file.type),
    size: formatFileSize(file.size),
    rawSize: file.size,
    dimension: randomFrom(["4000 × 3000", "4032 × 3024", "1920 × 1080", "1280 × 853", "3024 × 2016"]),
    metadata,
    sensitiveCount,
    status: STATUS.UNPROCESSED,
    cleanResult: null
  };
}

export function resolveLatest(images, id) {
  return images.find((img) => img.id === id);
}

export function buildInitialImages() {
  const samples = [
    {
      name: "IMG_20240520_103512.jpg",
      format: "JPG",
      size: "3.21 MB",
      rawSize: 3210000,
      dimension: "4000 × 3000",
      url: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=240&q=80"
    },
    {
      name: "城市夜景.png",
      format: "PNG",
      size: "1.58 MB",
      rawSize: 1580000,
      dimension: "1920 × 1080",
      url: "https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=240&q=80"
    },
    {
      name: "绿叶特写.webp",
      format: "WEBP",
      size: "842 KB",
      rawSize: 842000,
      dimension: "1280 × 853",
      url: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=240&q=80"
    },
    {
      name: "可爱狗狗.jpg",
      format: "JPG",
      size: "2.45 MB",
      rawSize: 2450000,
      dimension: "3024 × 2016",
      url: "https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=240&q=80"
    },
    {
      name: "合同扫描.jpg",
      format: "JPG",
      size: "1.12 MB",
      rawSize: 1120000,
      dimension: "2480 × 3508",
      url: "https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&w=240&q=80",
      failed: true
    }
  ];

  return samples.map((sample, index) => {
    const fakeFile = {
      name: sample.name,
      type: `image/${sample.format.toLowerCase() === "jpg" ? "jpeg" : sample.format.toLowerCase()}`,
      size: sample.rawSize
    };
    const metadata = buildMetadata(fakeFile);
    const item = {
      id: `sample-${index}`,
      file: fakeFile,
      name: sample.name,
      url: sample.url,
      cleanUrl: sample.url,
      format: sample.format,
      size: sample.size,
      rawSize: sample.rawSize,
      dimension: sample.dimension,
      metadata,
      sensitiveCount: metadata.filter((m) => sensitiveCategoryKeys.includes(m.category) && m.deletable).length,
      status: sample.failed ? STATUS.FAILED : index === 2 ? STATUS.CLEANED : STATUS.UNPROCESSED,
      cleanResult: null
    };

    if (item.status === STATUS.CLEANED) {
      const removed = item.metadata.filter((m) => ["location", "device"].includes(m.category)).slice(0, 8);
      item.metadata = item.metadata.filter((m) => !removed.some((r) => r.id === m.id));
      item.cleanResult = {
        count: removed.length,
        removed,
        cleanedAt: new Date().toLocaleString("zh-CN"),
        newFileName: buildCleanFileName(item.name)
      };
      item.sensitiveCount = item.metadata.filter((m) => sensitiveCategoryKeys.includes(m.category) && m.deletable).length;
    }

    return item;
  });
}
