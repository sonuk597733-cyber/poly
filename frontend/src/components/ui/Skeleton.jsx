import React from "react";
import "./Skeleton.css";

export function Skeleton({ width = "100%", height = "16px", radius = "8px", className = "" }) {
  return (
    <span
      className={`cos-skeleton ${className}`.trim()}
      style={{ width, height, borderRadius: radius }}
      aria-hidden="true"
    />
  );
}

export function SkeletonCard({ lines = 3 }) {
  return (
    <div className="cos-skeleton-card" aria-hidden="true">
      <Skeleton width="42%" height="14px" />
      <Skeleton width="68%" height="26px" />
      {Array.from({ length: Math.max(0, lines - 2) }).map((_, idx) => (
        <Skeleton key={idx} width={`${85 - idx * 12}%`} height="12px" />
      ))}
    </div>
  );
}

export function SkeletonTable({ rows = 5, cols = 4 }) {
  return (
    <div className="cos-skeleton-table" aria-hidden="true">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="cos-skeleton-row">
          {Array.from({ length: cols }).map((__, c) => (
            <Skeleton key={c} height="14px" width={c === 0 ? "28%" : "18%"} />
          ))}
        </div>
      ))}
    </div>
  );
}
