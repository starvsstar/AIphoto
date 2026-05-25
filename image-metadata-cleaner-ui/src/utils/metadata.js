import { categoryConfig } from "../constants/categories.js";
import { getFileFormat, formatFileSize, randomFrom } from "./format.js";

const detailPriorityCategories = ["device", "time", "location", "software", "ai"];

function meta(field, value, category, risk, deletable = true) {
  return {
    id: `${category}-${field}-${Math.random().toString(36).slice(2, 8)}`,
    field,
    value,
    category,
    risk,
    deletable
  };
}

export function buildMetadata(file) {
  const format = getFileFormat(file.name, file.type);

  const baseEntries = [
    meta("文件名", file.name, "basic", "low", false),
    meta("文件格式", format, "basic", "low", false),
    meta("MIME 类型", file.type || `image/${format.toLowerCase()}`, "basic", "low", false),
    meta("文件大小", formatFileSize(file.size), "basic", "low", false),
    meta("图片宽度", randomFrom(["4000 px", "3024 px", "1920 px", "1280 px"]), "basic", "low", false),
    meta("图片高度", randomFrom(["3000 px", "4032 px", "1080 px", "853 px"]), "basic", "low", false),
    meta("色彩空间", "RGB", "basic", "low", false),
    meta("位深度", "24", "basic", "low", false),
    meta("压缩方式", `${format} baseline`, "basic", "low", false)
  ];

  const deviceEntries = [
    meta("品牌", randomFrom(["Apple", "Canon", "Sony", "Nikon"]), "device", "medium", true),
    meta("型号", randomFrom(["iPhone 15 Pro", "EOS 5D Mark IV", "Alpha 7 IV", "D850"]), "device", "medium", true),
    meta("镜头型号", randomFrom(["back triple camera 6.765mm f/1.78", "FE 24-70mm F2.8 GM", "EF 50mm f/1.8 STM"]), "device", "medium", true),
    meta("序列号", randomFrom(["F2LQWJ7K9X", "1234567890", "SN-20240520-88"]), "device", "high", true)
  ];

  const shootingEntries = [
    meta("光圈", randomFrom(["f/1.8", "f/2.8", "f/5.6"]), "shooting", "low", true),
    meta("快门速度", randomFrom(["1/120", "1/250", "1/60"]), "shooting", "low", true),
    meta("ISO", randomFrom(["100", "200", "640"]), "shooting", "low", true),
    meta("焦距", randomFrom(["26mm", "35mm", "50mm"]), "shooting", "low", true)
  ];

  const timeEntries = [
    meta("拍摄时间", "2024:05:20 10:35:12", "time", "high", true),
    meta("创建时间", "2024:05:20 10:35:12", "time", "medium", true),
    meta("修改时间", "2024:05:20 10:42:18", "time", "medium", true)
  ];

  const locationEntries = [
    meta("纬度", "31.2304", "location", "high", true),
    meta("经度", "121.4737", "location", "high", true),
    meta("海拔", "23.4 m", "location", "medium", true),
    meta("拍摄方向", "89.23", "location", "medium", true)
  ];

  const softwareEntries = [
    meta("软件", randomFrom(["Adobe Photoshop 25.0", "Lightroom Classic", "iOS 17.5", "Capture One"]), "software", "medium", true),
    meta("创建工具", randomFrom(["Photoshop", "Camera App", "Lightroom"]), "software", "medium", true)
  ];

  const aiEntries =
    file.name.toLowerCase().includes("ai") || format === "PNG" || Math.random() > 0.55
      ? [
          meta("提示词", "山湖风景，晴朗天空，细节清晰，电影感光线", "ai", "high", true),
          meta("种子", "1234567890", "ai", "medium", true),
          meta("模型", randomFrom(["Stable Diffusion XL", "Midjourney v6", "DALL-E"]), "ai", "medium", true)
        ]
      : [];

  const copyrightEntries = [
    meta("Author", "Unknown", "copyright", "medium", true),
    meta("Copyright", "All rights reserved", "copyright", "medium", true)
  ];

  const rawEntries = [
    meta("原始配置类型", "exif", "raw", "low", true),
    meta("元数据来源", "用于 UI 预览的模拟元数据", "raw", "low", true)
  ];

  return [
    ...baseEntries,
    ...deviceEntries,
    ...shootingEntries,
    ...timeEntries,
    ...locationEntries,
    ...softwareEntries,
    ...aiEntries,
    ...copyrightEntries,
    ...rawEntries
  ];
}

export function groupMetadata(metadata) {
  return categoryConfig
    .map((cat) => ({
      ...cat,
      items: metadata.filter((item) => item.category === cat.key)
    }))
    .filter((cat) => cat.items.length > 0);
}

export function selectDetailRows(metadata, limit = metadata.length) {
  const preferred = [];
  const fallback = [];

  metadata.forEach((item) => {
    if (detailPriorityCategories.includes(item.category)) {
      preferred.push(item);
    } else {
      fallback.push(item);
    }
  });

  return [...preferred, ...fallback].slice(0, limit);
}

export function mergeDeletedMetadata(beforeMetadata = [], afterMetadata = [], removedFields = []) {
  const merged = [...afterMetadata];
  const currentIds = new Set(afterMetadata.map((item) => item.id));

  removedFields.forEach((item) => {
    if (currentIds.has(item.id)) {
      return;
    }

    merged.push({
      ...item,
      deleted: true,
      deletable: false,
      deletedExplicitly: true
    });
  });

  return merged;
}

export default {
  buildMetadata,
  groupMetadata,
  selectDetailRows,
  mergeDeletedMetadata
};
