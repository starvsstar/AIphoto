import React from "react";
import { X } from "lucide-react";
import { STATUS, getStatusLabel } from "../constants/status";

export function Drawer({ title, onClose, children, wide = false }) {
  return (
    <div className="drawer-layer">
      <aside className={`drawer ${wide ? "wide" : ""}`}>
        <div className="drawer-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose}>
            <X size={21} />
          </button>
        </div>
        <div className="drawer-body">{children}</div>
      </aside>
    </div>
  );
}

export function SectionTitle({ children }) {
  return <h4 className="section-title">{children}</h4>;
}

export function StatusTag({ status }) {
  const map = {
    [STATUS.UNPROCESSED]: "gray",
    [STATUS.CLEANED]: "green",
    [STATUS.FAILED]: "red",
    [STATUS.READING]: "blue",
    [STATUS.CLEANING]: "blue"
  };

  return <span className={`status ${map[status] || "gray"}`}>{getStatusLabel(status)}</span>;
}

export function RiskTag({ risk }) {
  const label = risk === "high" ? "高" : risk === "medium" ? "中" : "低";
  return <span className={`risk ${risk}`}>{label}</span>;
}
