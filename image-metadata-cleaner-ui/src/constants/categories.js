import { FileText, Camera, Clock3, MapPin, Wand2, Sparkles, FolderOpen, Layers } from "lucide-react";

export const categoryConfig = [
  { key: "basic", label: "基础文件信息", icon: FileText },
  { key: "device", label: "拍摄设备", icon: Camera },
  { key: "shooting", label: "拍摄参数", icon: Layers },
  { key: "time", label: "时间信息", icon: Clock3 },
  { key: "location", label: "位置信息", icon: MapPin },
  { key: "software", label: "软件信息", icon: Wand2 },
  { key: "ai", label: "AI 生成信息", icon: Sparkles },
  { key: "copyright", label: "版权信息", icon: FileText },
  { key: "raw", label: "原始数据", icon: FolderOpen }
];

export const sensitiveCategoryKeys = ["location", "device", "time", "ai", "software"];

export function categoryLabel(key) {
  return categoryConfig.find((item) => item.key === key)?.label || key;
}
