import React from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  Download,
  FileImage,
  Image as ImageIcon,
  Info,
  Trash2,
  Upload,
  Wand2
} from "lucide-react";
import { buildCleanFileName } from "../utils/format";
import { STATUS } from "../constants/status";
import { StatusTag } from "./common";

export const TAB_KEYS = {
  ALL: "all",
  UNPROCESSED: "unprocessed",
  CLEANED: "cleaned",
  FAILED: "failed"
};

export function Header({ onUpload, onBatchClean, onClear, images }) {
  const cleaned = images.filter((img) => img.status === STATUS.CLEANED);

  function batchDownload() {
    if (cleaned.length === 0) {
      window.alert("当前没有可下载的已清理图片。");
      return;
    }
    window.alert("批量下载接口还没接入，当前只能逐张下载。");
  }

  return (
    <header className="topbar">
      <div className="brand">
        <div className="brand-icon">
          <ImageIcon size={28} />
        </div>
        <div>
          <h1>图片元数据清理台</h1>
          <p>上传图片，查看元数据，按字段或预设规则生成已清理的新文件。</p>
        </div>
      </div>
      <div className="top-actions">
        <button className="btn primary" onClick={onUpload}>
          <Upload size={17} />
          上传图片
        </button>
        <button className="btn" onClick={onBatchClean}>
          <Wand2 size={17} />
          批量清理
        </button>
        <button className="btn" onClick={batchDownload}>
          <Download size={17} />
          批量下载
        </button>
        <button className="btn" onClick={onClear}>
          <Trash2 size={17} />
          清空列表
        </button>
      </div>
    </header>
  );
}

export function Stats({ stats }) {
  const cards = [
    { title: "总图片数", value: stats.total, icon: ImageIcon, className: "blue" },
    { title: "待处理", value: stats.unprocessed, icon: Clock3, className: "orange" },
    { title: "已清理", value: stats.cleaned, icon: CheckCircle2, className: "green" },
    { title: "失败", value: stats.failed, icon: AlertCircle, className: "red" }
  ];

  return (
    <section className="stats-grid">
      {cards.map(({ title, value, icon: Icon, className }) => (
        <div className="stat-card" key={title}>
          <div className={`stat-icon ${className}`}>
            <Icon size={26} />
          </div>
          <div>
            <p>{title}</p>
            <strong className={className}>{value}</strong>
          </div>
        </div>
      ))}
    </section>
  );
}

export function Tabs({ active, onChange }) {
  const tabs = [
    { key: TAB_KEYS.ALL, label: "全部" },
    { key: TAB_KEYS.UNPROCESSED, label: "待处理" },
    { key: TAB_KEYS.CLEANED, label: "已清理" },
    { key: TAB_KEYS.FAILED, label: "失败" }
  ];

  return (
    <div className="tabs">
      {tabs.map((tab) => (
        <button key={tab.key} className={active === tab.key ? "active" : ""} onClick={() => onChange(tab.key)}>
          {tab.label}
        </button>
      ))}
    </div>
  );
}

export function EmptyState({ onUpload }) {
  return (
    <div className="empty">
      <FileImage size={54} />
      <h2>还没有图片</h2>
      <p>先上传一批图片，前端会从后端读取列表、元数据和清理结果。</p>
      <button className="btn primary" onClick={onUpload}>
        <Upload size={17} />
        上传图片
      </button>
    </div>
  );
}

export function ImageTable({ images, onDetail, onClean, onResult, onDelete, onRetry }) {
  return (
    <div className="table-wrap">
      <table className="image-table">
        <thead>
          <tr>
            <th>图片</th>
            <th>格式</th>
            <th>大小</th>
            <th>尺寸</th>
            <th>元数据</th>
            <th>敏感项</th>
            <th>状态</th>
            <th>清理结果</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {images.map((img) => (
            <tr key={img.id} className={img.status === STATUS.CLEANED ? "cleaned-row" : ""}>
              <td>
                <div className="image-cell">
                  <img src={img.thumbnailUrl || img.url} alt={img.name} />
                  <span title={img.name}>{img.name}</span>
                </div>
              </td>
              <td>{img.format}</td>
              <td>{img.size}</td>
              <td>{img.dimension}</td>
              <td>
                {img.status === STATUS.FAILED ? (
                  "-"
                ) : (
                  <>
                    {img.metadataCount} 项
                    <Info size={14} className="muted-icon" />
                  </>
                )}
              </td>
              <td>
                {img.status === STATUS.FAILED ? "-" : <span className="orange-text">{img.sensitiveCount} 项</span>}
              </td>
              <td>
                <StatusTag status={img.status} />
              </td>
              <td>
                {img.status === STATUS.CLEANED && img.cleanResult ? (
                  <button className="link success-link" onClick={() => onResult(img)}>
                    {img.cleanResultText || `已删除 ${img.cleanResult.count || 0} 项`}
                  </button>
                ) : img.status === STATUS.FAILED ? (
                  <span className="red-text">{img.errorMessage || "读取失败"}</span>
                ) : (
                  img.cleanResultText || "-"
                )}
              </td>
              <td>
                <div className="row-actions">
                  <button className="link" onClick={() => onDetail(img)}>
                    详情
                  </button>
                  {img.status === STATUS.UNPROCESSED && (
                    <button className="link" onClick={() => onClean(img)}>
                      清理
                    </button>
                  )}
                  {img.status === STATUS.CLEANED && (
                    <a
                      className="link"
                      href={img.downloadUrl || img.cleanUrl || img.url}
                      download={img.cleanResult?.newFileName || buildCleanFileName(img.name)}
                    >
                      下载
                    </a>
                  )}
                  {img.status === STATUS.FAILED && (
                    <button className="link" onClick={() => onRetry(img.id)}>
                      重试
                    </button>
                  )}
                  <button className="link danger" onClick={() => onDelete(img.id)}>
                    删除
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
