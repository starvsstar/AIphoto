export const STATUS = {
  UNPROCESSED: "unprocessed",
  CLEANED: "cleaned",
  FAILED: "failed",
  READING: "reading",
  CLEANING: "cleaning"
};

export function getStatusLabel(status) {
  switch (status) {
    case STATUS.UNPROCESSED:
      return "未处理";
    case STATUS.CLEANED:
      return "已清理";
    case STATUS.FAILED:
      return "处理失败";
    case STATUS.READING:
      return "读取中";
    case STATUS.CLEANING:
      return "清理中";
    default:
      return status || "未知";
  }
}
