import React from 'react';

const STATUS_MAP = {
  Planning: 'badge-blue',
  'In Progress': 'badge-green',
  'On Hold': 'badge-amber',
  Completed: 'badge-navy',
};

export function StatusBadge({ status }) {
  const cls = STATUS_MAP[status] || 'badge-slate';
  return <span className={`badge ${cls}`}>{status}</span>;
}

export function SampleBadge({ label = 'Sample Reference' }) {
  return <span className="badge badge-amber">{label}</span>;
}
