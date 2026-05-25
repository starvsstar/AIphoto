import React, { useState } from "react";
import {
  Upload,
  FileImage,
  Info,
  X,
  MapPin,
  Camera,
  CalendarClock,
  Sparkles,
  ChevronRight,
  ChevronDown,
  Trash2,
  RotateCcw,
  ShieldCheck,
  Download,
  CheckCircle2,
  Wand2
} from "lucide-react";
import { Drawer, SectionTitle, StatusTag, RiskTag } from "./common";
import { groupMetadata, selectDetailRows } from "../utils/metadata";
import { expandSelectionIds, getLinkedSelectionSummary, toggleSelectionIds } from "../utils/clean-selection";
import { categoryLabel } from "../constants/categories";
import { formatFileSize, buildCleanFileName } from "../utils/format";
import { STATUS } from "../constants/status";

export function UploadModal({ onClose, onUpload }) {
  const [files, setFiles] = useState([]);

  function addFiles(fileList) {
    const list = Array.from(fileList || []);
    const imageFiles = list.filter((file) => file.type.startsWith("image/"));
    setFiles((prev) => [...prev, ...imageFiles]);
  }

  function removeFile(index) {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  }

  return (
    <div className="modal-mask">
      <div className="modal">
        <div className="modal-head">
          <h2>上传图片</h2>
          <button className="icon-btn" onClick={onClose}><X size={20} /></button>
        </div>
        <label
          className="upload-zone"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            addFiles(e.dataTransfer.files);
          }}
        >
          <Upload size={44} />
          <strong>拖拽图片到这里，或者点击选择图片</strong>
          <span>支持 JPG、JPEG、PNG、WEBP</span>
          <input type="file" multiple accept="image/*" onChange={(e) => addFiles(e.target.files)} />
        </label>

        <div className="selected-files">
          <div className="list-title">已选择 {files.length} 个文件</div>
          {files.length === 0 ? (
            <p className="muted">尚未选择图片。</p>
          ) : (
            files.map((file, index) => (
              <div className="file-row" key={`${file.name}-${index}`}>
                <FileImage size={24} />
                <span>{file.name}</span>
                <em>{formatFileSize(file.size)}</em>
                <button className="icon-btn" onClick={() => removeFile(index)}>
                  <X size={17} />
                </button>
              </div>
            ))
          )}
        </div>

        <div className="modal-foot">
          <p>
            <Info size={16} />
            上传后会自动显示在工作台中。
          </p>
          <div>
            <button className="btn" onClick={onClose}>
              取消
            </button>
            <button className="btn primary" disabled={files.length === 0} onClick={() => onUpload(files)}>
              确认上传
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function DetailDrawer({ image, onClose, onClean }) {
  const groups = groupMetadata(image.metadata);
  const detailRows = selectDetailRows(image.metadata);
  const cleanableCount = image.metadata.filter((item) => item.deletable && !item.deleted).length;

  return (
    <Drawer title="图片详情" onClose={onClose}>
      <div className="drawer-image-head">
        <img src={image.previewUrl || image.url} alt={image.name} />
        <div>
          <h3>{image.name}</h3>
          <p>
            <span>格式</span>
            {image.format}
          </p>
          <p>
            <span>大小</span>
            {image.size}
          </p>
          <p>
            <span>尺寸</span>
            {image.dimension}
          </p>
          <p>
            <span>状态</span>
            <StatusTag status={image.status} />
          </p>
        </div>
      </div>

      <SectionTitle>元信息分类摘要</SectionTitle>
      <div className="category-list">
        {groups.map((group) => (
          <div className="category-row" key={group.key}>
            <span>{group.label}</span>
            <strong>{group.items.length} 项</strong>
            <ChevronRight size={16} />
          </div>
        ))}
      </div>

      <SectionTitle>字段明细</SectionTitle>
      <div className="drawer-table">
        <table>
          <thead>
            <tr>
              <th>字段名</th>
              <th>当前值</th>
              <th>分类</th>
              <th>风险</th>
              <th>状态</th>
            </tr>
          </thead>
          <tbody>
            {detailRows.length > 0 ? (
              detailRows.map((item) => (
                <tr key={item.id} className={item.deleted ? "metadata-deleted-row" : ""}>
                  <td>{item.field}</td>
                  <td title={item.value}>{item.value}</td>
                  <td>{categoryLabel(item.category)}</td>
                  <td>
                    <RiskTag risk={item.risk} />
                  </td>
                  <td>
                    {item.deleted ? (
                      <span className="metadata-state deleted">已删除</span>
                    ) : item.deletable ? (
                      <span className="metadata-state active">可清理</span>
                    ) : (
                      <span className="metadata-state locked">保留</span>
                    )}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="5">暂无可展示的元数据字段</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="drawer-foot">
        <button className="btn" onClick={onClose}>
          关闭
        </button>
        <button className="btn primary" onClick={() => onClean(image)} disabled={cleanableCount === 0}>
          <Wand2 size={17} />
          {image.status === STATUS.CLEANED ? "继续清理" : "进入清理"}
        </button>
      </div>
    </Drawer>
  );
}

export function CleanDrawer({ image, onClose, onComplete }) {
  const [selected, setSelected] = useState(() => new Set());
  const [opened, setOpened] = useState(() => new Set(["location", "device", "time", "ai"]));
  const availableMetadata = image.metadata.filter((item) => item.deletable && !item.deleted);
  const linkedContainerTargets = new Set(
    availableMetadata
      .filter((item) => item.deleteScope === "container")
      .map((item) => item.deleteTarget || item.id)
  );
  const groups = groupMetadata(image.metadata).filter((group) =>
    group.items.some((item) => item.deleted || item.deletable)
  );

  function toggleField(id) {
    setSelected((prev) => toggleSelectionIds(availableMetadata, prev, id));
  }

  function toggleGroup(key) {
    setOpened((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function selectByCategories(keys) {
    const ids = availableMetadata.filter((item) => keys.includes(item.category)).map((item) => item.id);
    setSelected((prev) => new Set([...prev, ...expandSelectionIds(availableMetadata, ids)]));
  }

  function selectAll() {
    setSelected(new Set(availableMetadata.map((item) => item.id)));
  }

  function confirmClean() {
    if (selected.size === 0) {
      window.alert("请先选择需要删除的元信息。");
      return;
    }
    const confirmed = window.confirm("即将删除所选元信息并生成新图片，原图不会被修改。是否继续？");
    if (confirmed) {
      onComplete({ imageId: image.id, removeFields: Array.from(selected) });
    }
  }

  const presetButtons = [
    { label: "删除 GPS 信息", desc: "删除图片中的经纬度位置信息。", icon: MapPin, keys: ["location"] },
    { label: "删除设备信息", desc: "删除相机及拍摄设备相关信息。", icon: Camera, keys: ["device"] },
    { label: "删除时间信息", desc: "删除拍摄及修改时间信息。", icon: CalendarClock, keys: ["time"] },
    { label: "删除 AI 信息", desc: "删除 AI 生成相关元数据。", icon: Sparkles, keys: ["ai"] }
  ];

  return (
    <Drawer title="清理元信息" onClose={onClose} wide>
      <div className="clean-head">
        <img src={image.previewUrl || image.url} alt={image.name} />
        <div>
          <h3>{image.name}</h3>
          <p>
            发现 <strong>{availableMetadata.length}</strong> 项可继续清理元信息，其中敏感信息{" "}
            <strong>{image.sensitiveCount}</strong> 项。
          </p>
        </div>
      </div>

      <SectionTitle>快速清理</SectionTitle>
      <div className="preset-grid">
        {presetButtons.map(({ label, desc, icon: Icon, keys }) => (
          <button className="preset-card" key={label} onClick={() => selectByCategories(keys)}>
            <Icon size={22} />
            <span>{label}</span>
            <small>{desc}</small>
            <ChevronRight size={15} />
          </button>
        ))}
        <button className="preset-card full danger-card" onClick={selectAll}>
          <Trash2 size={22} />
          <span>删除全部元信息</span>
          <small>删除所有可清理元信息，共 {availableMetadata.length} 项。</small>
        </button>
      </div>

      <SectionTitle>手动选择字段</SectionTitle>
      {linkedContainerTargets.size > 0 ? (
        <div className="selection-notice">
          <strong>部分字段会联动删除。</strong>
          <span>当字段属于同一个元数据容器时，勾选其中一项会自动联动选择同容器字段。</span>
        </div>
      ) : null}
      <div className="field-groups">
        {groups.map((group) => (
          <div className="field-group" key={group.key}>
            <button className="field-group-head" onClick={() => toggleGroup(group.key)}>
              <span>
                {opened.has(group.key) ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                {group.label}（共 {group.items.length} 项）
              </span>
              <span>{group.items.filter((item) => selected.has(item.id)).length} 已选</span>
            </button>
            {opened.has(group.key) && (
              <div className="field-list">
                {group.items.map((item) => {
                  const linkedSummary = getLinkedSelectionSummary(availableMetadata, item);

                  return (
                  <label className={`field-item ${item.deleted ? "deleted" : ""}`} key={item.id}>
                    <input
                      type="checkbox"
                      checked={selected.has(item.id)}
                      onChange={() => toggleField(item.id)}
                      disabled={!item.deletable || item.deleted}
                    />
                    <span>
                      {item.field}
                      {linkedSummary ? <small className="field-hint">联动删除 {linkedSummary.linkedCount} 项</small> : null}
                    </span>
                    <em title={item.value}>{item.deleted ? "已删除" : item.value}</em>
                  </label>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="drawer-foot fixed">
        <span>
          已选择 <strong className="orange-text">{selected.size}</strong> 项
        </span>
        <div>
          <button className="btn" onClick={() => setSelected(new Set())}>
            <RotateCcw size={17} />
            重置选择
          </button>
          <button className="btn danger-primary" onClick={confirmClean} disabled={availableMetadata.length === 0}>
            <Trash2 size={17} />
            确认清理
          </button>
        </div>
      </div>
    </Drawer>
  );
}

export function ResultDrawer({ image, onClose }) {
  const removed = image.cleanResult?.removed || [];
  const grouped = groupMetadata(removed);

  return (
    <Drawer title="清理结果详情" onClose={onClose}>
      <div className="result-success">
        <CheckCircle2 size={36} />
        <div>
          <h3>清理完成，已删除 {image.cleanResult?.count || 0} 项元信息</h3>
          <p>{image.cleanResult?.cleanedAt}</p>
        </div>
      </div>

      <div className="file-compare">
        <div>
          <span>原文件</span>
          <strong>{image.name}</strong>
        </div>
        <ChevronRight size={20} />
        <div>
          <span>新文件</span>
          <strong>{image.cleanResult?.newFileName || buildCleanFileName(image.name)}</strong>
        </div>
      </div>

      <SectionTitle>清理摘要</SectionTitle>
      <div className="category-list">
        {grouped.map((group) => (
          <div className="category-row" key={group.key}>
            <span>{group.label}</span>
            <strong className="red-text">删除 {group.items.length} 项</strong>
          </div>
        ))}
      </div>

      <SectionTitle>删除字段明细</SectionTitle>
      <div className="tag-list">
        {removed.map((item) => (
          <span className="removed-tag" key={item.id}>
            {item.field}
            <em>已删除</em>
          </span>
        ))}
      </div>

      <SectionTitle>预览新文件</SectionTitle>
      <div className="preview-card">
        <img src={image.previewUrl || image.cleanUrl || image.url} alt={image.name} />
        <div>
          <p>{image.dimension}</p>
          <p>{image.format}</p>
          <p>{image.size}</p>
        </div>
      </div>

      <div className="safe-banner">
        <ShieldCheck size={17} />
        原图未被修改，所有更改仅应用于新文件。
      </div>

      <div className="drawer-foot">
        <button className="btn" onClick={onClose}>
          关闭
        </button>
        <a
          className="btn primary"
          href={image.downloadUrl || image.cleanResult?.downloadUrl || image.cleanUrl || image.url}
          download={image.cleanResult?.newFileName || buildCleanFileName(image.name)}
        >
          <Download size={17} />
          下载图片
        </a>
      </div>
    </Drawer>
  );
}
