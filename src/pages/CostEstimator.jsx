import React, { useState, useMemo, useEffect } from 'react';
import {
  Plus,
  Trash2,
  Save,
  Download,
  FilePlus2,
  FolderOpen,
  Edit3,
  Check,
  X,
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { useApp } from '../context/AppContext';
import {
  ESTIMATE_CATEGORIES,
  PROJECT_TYPES,
  NIGERIAN_LOCATIONS,
  COMMON_UNITS,
} from '../data/referenceData';
import { formatCurrency, formatDate, uid } from '../lib/formatters';
import { generateEstimatePDF } from '../lib/pdfGenerator';
import { Disclaimer } from '../components/common/Disclaimer';
import { ConfirmDialog } from '../components/common/Modal';

const EMPTY_ESTIMATE = {
  id: null,
  projectId: '',
  projectName: '',
  location: 'Lagos',
  projectType: 'Residential Building',
  description: '',
  dimensions: '',
  items: [
    { id: 'i1', category: 'Site preparation', description: 'Site clearing and setting out', unit: 'lot', quantity: 1, unitPrice: 250000 },
    { id: 'i2', category: 'Foundation', description: 'Foundation concrete (1:2:4 mix)', unit: 'm³', quantity: 18, unitPrice: 135000 },
    { id: 'i3', category: 'Blockwork', description: '9-inch hollow sandcrete blocks', unit: 'pcs', quantity: 2200, unitPrice: 950 },
  ],
  allowances: {
    wastagePct: 5,
    labourPct: 18,
    transportPct: 4,
    contingencyPct: 10,
    otherExpenses: 0,
  },
};

export function CostEstimator() {
  const {
    estimates,
    projects,
    editingEstimateId,
    setEditingEstimateId,
    saveEstimate,
    deleteEstimate,
    settings,
    user,
    showToast,
  } = useApp();

  const currency = settings.currency || 'NGN';
  const [est, setEst] = useState(EMPTY_ESTIMATE);
  const [newItem, setNewItem] = useState({
    category: ESTIMATE_CATEGORIES[0],
    description: '',
    unit: 'pcs',
    quantity: '1',
    unitPrice: '',
  });
  const [editingItemId, setEditingItemId] = useState(null);
  const [editDraft, setEditDraft] = useState(null);
  const [filterCategory, setFilterCategory] = useState('All');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [itemError, setItemError] = useState('');

  // Load selected estimate if navigating from another page
  useEffect(() => {
    if (editingEstimateId) {
      const found = estimates.find((e) => e.id === editingEstimateId);
      if (found) setEst(found);
    }
  }, [editingEstimateId, estimates]);

  const totals = useMemo(() => {
    const subtotal = (est.items || []).reduce(
      (sum, it) => sum + (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0),
      0
    );
    const wastage = subtotal * ((Number(est.allowances.wastagePct) || 0) / 100);
    const labour = subtotal * ((Number(est.allowances.labourPct) || 0) / 100);
    const transport = subtotal * ((Number(est.allowances.transportPct) || 0) / 100);
    const contingency = (subtotal + wastage + labour + transport) * ((Number(est.allowances.contingencyPct) || 0) / 100);
    const other = Number(est.allowances.otherExpenses) || 0;
    const grandTotal = subtotal + wastage + labour + transport + contingency + other;

    const byCategoryMap = {};
    (est.items || []).forEach((it) => {
      const val = (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0);
      byCategoryMap[it.category] = (byCategoryMap[it.category] || 0) + val;
    });
    const byCategory = Object.entries(byCategoryMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);

    return { subtotal, wastage, labour, transport, contingency, other, grandTotal, byCategory };
  }, [est]);

  const filteredItems = useMemo(() => {
    if (filterCategory === 'All') return est.items || [];
    return (est.items || []).filter((it) => it.category === filterCategory);
  }, [est.items, filterCategory]);

  const handleAddItem = (e) => {
    e.preventDefault();
    setItemError('');
    const qty = Number(newItem.quantity);
    const price = Number(newItem.unitPrice);
    if (!newItem.description.trim()) {
      setItemError('Please enter an item description.');
      return;
    }
    if (!Number.isFinite(qty) || qty <= 0) {
      setItemError('Quantity must be greater than 0.');
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      setItemError('Unit price cannot be negative.');
      return;
    }

    const entry = {
      id: uid('itm'),
      category: newItem.category,
      description: newItem.description.trim(),
      unit: newItem.unit,
      quantity: qty,
      unitPrice: price,
    };
    setEst((prev) => ({ ...prev, items: [...prev.items, entry] }));
    setNewItem((prev) => ({ ...prev, description: '', quantity: '1', unitPrice: '' }));
  };

  const handleRemoveItem = (id) => {
    setEst((prev) => ({ ...prev, items: prev.items.filter((i) => i.id !== id) }));
  };

  const startEditItem = (item) => {
    setEditingItemId(item.id);
    setEditDraft({ ...item });
  };

  const saveEditItem = () => {
    if (!editDraft.description.trim() || Number(editDraft.quantity) <= 0 || Number(editDraft.unitPrice) < 0) {
      showToast('Enter valid description, positive quantity, and non-negative unit price.', 'error');
      return;
    }
    setEst((prev) => ({
      ...prev,
      items: prev.items.map((it) =>
        it.id === editingItemId
          ? { ...editDraft, quantity: Number(editDraft.quantity), unitPrice: Number(editDraft.unitPrice) }
          : it
      ),
    }));
    setEditingItemId(null);
    setEditDraft(null);
  };

  const handleSaveEstimate = () => {
    if (!est.projectName.trim()) {
      showToast('Please enter a project / estimate name before saving.', 'error');
      return;
    }
    if (!est.items.length) {
      showToast('Add at least one estimate line item before saving.', 'error');
      return;
    }
    const id = saveEstimate({
      ...est,
      subtotal: totals.subtotal,
      grandTotal: totals.grandTotal,
    });
    setEst((prev) => ({ ...prev, id }));
    setEditingEstimateId(id);
  };

  const handleNewBlank = () => {
    setEditingEstimateId(null);
    setEst({ ...EMPTY_ESTIMATE, id: null, projectName: '', items: [] });
  };

  const handleExportPDF = () => {
    if (!est.items.length) {
      showToast('Add at least one item before exporting a PDF.', 'warning');
      return;
    }
    generateEstimatePDF(
      { ...est, projectName: est.projectName || 'Draft Estimate', grandTotal: totals.grandTotal },
      { currency, userName: user?.fullName }
    );
    showToast('Cost estimate PDF downloaded.');
  };

  return (
    <div className="stack-lg">
      {/* Top Toolbar */}
      <div className="row-between">
        <div>
          <h2 style={{ fontSize: 18 }}>Bill of Quantities & Cost Estimator</h2>
          <p className="text-sm text-muted">Organise items across 12 construction stages with live totals and allowances.</p>
        </div>
        <div className="row-wrap">
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleNewBlank}>
            <FilePlus2 size={15} /> New Blank
          </button>
          <button type="button" className="btn btn-navy btn-sm" onClick={handleExportPDF}>
            <Download size={15} /> Export PDF
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={handleSaveEstimate}>
            <Save size={15} /> {est.id ? 'Update Estimate' : 'Save Estimate'}
          </button>
        </div>
      </div>

      {/* Saved Estimates Bar */}
      {estimates.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title"><FolderOpen size={16} /> Saved Estimates ({estimates.length})</h3>
          </div>
          <div className="card-body" style={{ display: 'flex', gap: 10, overflowX: 'auto', paddingBottom: 16 }}>
            {estimates.map((saved) => (
              <div
                key={saved.id}
                style={{
                  minWidth: 230,
                  padding: '12px 14px',
                  borderRadius: 10,
                  border: est.id === saved.id ? '2px solid var(--green)' : '1px solid var(--border)',
                  background: est.id === saved.id ? 'var(--green-soft)' : 'var(--bg-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div className="row-between">
                  <span className="font-semibold text-sm" style={{ cursor: 'pointer' }} onClick={() => { setEst(saved); setEditingEstimateId(saved.id); }}>
                    {saved.projectName}
                  </span>
                  <button type="button" className="btn btn-ghost btn-icon text-danger" style={{ padding: 3 }} onClick={() => setDeleteTarget(saved)}>
                    <Trash2 size={13} />
                  </button>
                </div>
                <div className="text-xs text-muted">{saved.location} • {saved.items?.length || 0} items</div>
                <div className="row-between">
                  <span className="font-bold text-green text-sm mono">{formatCurrency(saved.grandTotal, currency)}</span>
                  <span className="text-xs text-muted">{formatDate(saved.updatedAt)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Project Metadata */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Project & Estimate Details</h3>
          <span className="badge badge-amber">Starter unit prices are illustrative — verify locally</span>
        </div>
        <div className="card-body">
          <div className="form-grid-3">
            <div className="form-group">
              <label className="form-label">Estimate / Project Name *</label>
              <input
                type="text"
                className="input"
                placeholder="e.g., 3-Bedroom Bungalow Estimate"
                value={est.projectName}
                onChange={(e) => setEst((p) => ({ ...p, projectName: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Link to Existing Project</label>
              <select
                className="select"
                value={est.projectId || ''}
                onChange={(e) => {
                  const prj = projects.find((p) => p.id === e.target.value);
                  setEst((p) => ({
                    ...p,
                    projectId: e.target.value,
                    projectName: p.projectName || prj?.name || '',
                    location: prj?.location || p.location,
                  }));
                }}
              >
                <option value="">— Standalone Estimate —</option>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Location</label>
              <select className="select" value={est.location} onChange={(e) => setEst((p) => ({ ...p, location: e.target.value }))}>
                {NIGERIAN_LOCATIONS.map((l) => <option key={l}>{l}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Project Type</label>
              <select className="select" value={est.projectType} onChange={(e) => setEst((p) => ({ ...p, projectType: e.target.value }))}>
                {PROJECT_TYPES.map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Dimensions / Built Area</label>
              <input
                type="text"
                className="input"
                placeholder="e.g., 15m × 12m (180 m²)"
                value={est.dimensions}
                onChange={(e) => setEst((p) => ({ ...p, dimensions: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Short Description</label>
              <input
                type="text"
                className="input"
                placeholder="Scope summary or specification notes"
                value={est.description}
                onChange={(e) => setEst((p) => ({ ...p, description: e.target.value }))}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Add Line Item Form */}
      <form className="card" onSubmit={handleAddItem}>
        <div className="card-header">
          <h3 className="card-title">Add Estimate Line Item</h3>
        </div>
        <div className="card-body">
          {itemError && <div className="form-error mb-2">{itemError}</div>}
          <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1.6fr 0.75fr 0.65fr 0.9fr auto', gap: 10, alignItems: 'end' }} className="responsive-item-row">
            <div className="form-group">
              <label className="form-label">Category</label>
              <select className="select" value={newItem.category} onChange={(e) => setNewItem((p) => ({ ...p, category: e.target.value }))}>
                {ESTIMATE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Description *</label>
              <input type="text" className="input" placeholder="e.g., Portland cement (50kg)" value={newItem.description} onChange={(e) => setNewItem((p) => ({ ...p, description: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Unit</label>
              <select className="select" value={newItem.unit} onChange={(e) => setNewItem((p) => ({ ...p, unit: e.target.value }))}>
                {COMMON_UNITS.map((u) => <option key={u}>{u}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Qty *</label>
              <input type="number" step="any" min="0" className="input" value={newItem.quantity} onChange={(e) => setNewItem((p) => ({ ...p, quantity: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Unit Price (₦) *</label>
              <input type="number" step="any" min="0" className="input" placeholder="0" value={newItem.unitPrice} onChange={(e) => setNewItem((p) => ({ ...p, unitPrice: e.target.value }))} />
            </div>
            <button type="submit" className="btn btn-primary" style={{ height: 39 }}>
              <Plus size={16} /> Add
            </button>
          </div>
        </div>
      </form>

      {/* Estimate Table */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Estimate Items ({filteredItems.length})</h3>
            <p className="card-subtitle">Click edit on any row to update quantities or rates live</p>
          </div>
          <select className="select" style={{ width: 220 }} value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}>
            <option value="All">All 12 Categories</option>
            {ESTIMATE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Category</th>
                <th>Item Description</th>
                <th>Unit</th>
                <th className="text-right">Qty</th>
                <th className="text-right">Unit Price</th>
                <th className="text-right">Total Amount</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: 32 }} className="text-muted">
                    No estimate items in this category yet. Use the form above to add materials, labour, or works.
                  </td>
                </tr>
              ) : (
                filteredItems.map((it) => {
                  const isEditing = editingItemId === it.id;
                  const amount = (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0);
                  return (
                    <tr key={it.id}>
                      <td>
                        {isEditing ? (
                          <select className="select" value={editDraft.category} onChange={(e) => setEditDraft((d) => ({ ...d, category: e.target.value }))}>
                            {ESTIMATE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                          </select>
                        ) : (
                          <span className="badge badge-slate">{it.category}</span>
                        )}
                      </td>
                      <td>
                        {isEditing ? (
                          <input className="input" value={editDraft.description} onChange={(e) => setEditDraft((d) => ({ ...d, description: e.target.value }))} />
                        ) : (
                          <span className="font-semibold">{it.description}</span>
                        )}
                      </td>
                      <td>
                        {isEditing ? (
                          <select className="select" value={editDraft.unit} onChange={(e) => setEditDraft((d) => ({ ...d, unit: e.target.value }))}>
                            {COMMON_UNITS.map((u) => <option key={u}>{u}</option>)}
                          </select>
                        ) : it.unit}
                      </td>
                      <td className="text-right mono">
                        {isEditing ? (
                          <input type="number" step="any" min="0" className="input" style={{ width: 84, textAlign: 'right' }} value={editDraft.quantity} onChange={(e) => setEditDraft((d) => ({ ...d, quantity: e.target.value }))} />
                        ) : it.quantity}
                      </td>
                      <td className="text-right mono">
                        {isEditing ? (
                          <input type="number" step="any" min="0" className="input" style={{ width: 115, textAlign: 'right' }} value={editDraft.unitPrice} onChange={(e) => setEditDraft((d) => ({ ...d, unitPrice: e.target.value }))} />
                        ) : formatCurrency(it.unitPrice, currency)}
                      </td>
                      <td className="text-right font-bold mono">{formatCurrency(amount, currency)}</td>
                      <td className="text-right">
                        <div className="row" style={{ justifyContent: 'flex-end', gap: 4 }}>
                          {isEditing ? (
                            <>
                              <button type="button" className="btn btn-primary btn-icon" onClick={saveEditItem} title="Save row"><Check size={14} /></button>
                              <button type="button" className="btn btn-secondary btn-icon" onClick={() => setEditingItemId(null)} title="Cancel"><X size={14} /></button>
                            </>
                          ) : (
                            <>
                              <button type="button" className="btn btn-ghost btn-icon" onClick={() => startEditItem(it)} title="Edit row"><Edit3 size={14} /></button>
                              <button type="button" className="btn btn-ghost btn-icon text-danger" onClick={() => handleRemoveItem(it.id)} title="Remove row"><Trash2 size={14} /></button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Allowances + Cost Summary + Chart */}
      <div className="grid-asymmetric">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Cost Breakdown by Category</h3>
              <p className="card-subtitle">Base cost before allowances</p>
            </div>
          </div>
          <div className="card-body" style={{ height: 290 }}>
            {totals.byCategory.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={totals.byCategory} margin={{ top: 8, right: 12, left: 0, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="name" tick={{ fontSize: 10.5, fill: 'var(--text-muted)' }} angle={-15} textAnchor="end" interval={0} height={54} />
                  <YAxis tickFormatter={(v) => formatCurrency(v, currency, { compact: true })} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} width={72} />
                  <Tooltip
                    formatter={(val) => formatCurrency(val, currency)}
                    contentStyle={{ borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-surface)', color: 'var(--text-main)' }}
                  />
                  <Bar dataKey="value" fill="#15966B" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ paddingTop: 90, textAlign: 'center' }} className="text-muted text-sm">
                Add estimate items to see the category breakdown chart.
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Allowances & Total Summary</h3>
          </div>
          <div className="card-body stack-sm">
            <div className="form-grid" style={{ gap: 10 }}>
              <div className="form-group">
                <label className="form-label">Wastage (%)</label>
                <input type="number" step="any" min="0" max="50" className="input" value={est.allowances.wastagePct} onChange={(e) => setEst((p) => ({ ...p, allowances: { ...p.allowances, wastagePct: e.target.value } }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Labour (%)</label>
                <input type="number" step="any" min="0" max="100" className="input" value={est.allowances.labourPct} onChange={(e) => setEst((p) => ({ ...p, allowances: { ...p.allowances, labourPct: e.target.value } }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Transport / Haulage (%)</label>
                <input type="number" step="any" min="0" max="50" className="input" value={est.allowances.transportPct} onChange={(e) => setEst((p) => ({ ...p, allowances: { ...p.allowances, transportPct: e.target.value } }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Contingency (%)</label>
                <input type="number" step="any" min="0" max="50" className="input" value={est.allowances.contingencyPct} onChange={(e) => setEst((p) => ({ ...p, allowances: { ...p.allowances, contingencyPct: e.target.value } }))} />
              </div>
              <div className="form-group full">
                <label className="form-label">Other Fixed Project Expenses (₦)</label>
                <input type="number" step="any" min="0" className="input" value={est.allowances.otherExpenses} onChange={(e) => setEst((p) => ({ ...p, allowances: { ...p.allowances, otherExpenses: e.target.value } }))} />
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12, marginTop: 6 }} className="stack-sm text-sm">
              <div className="row-between"><span className="text-muted">Base Items Subtotal</span><span className="font-semibold mono">{formatCurrency(totals.subtotal, currency)}</span></div>
              <div className="row-between"><span className="text-muted">Wastage ({est.allowances.wastagePct || 0}%)</span><span className="mono">{formatCurrency(totals.wastage, currency)}</span></div>
              <div className="row-between"><span className="text-muted">Labour ({est.allowances.labourPct || 0}%)</span><span className="mono">{formatCurrency(totals.labour, currency)}</span></div>
              <div className="row-between"><span className="text-muted">Transport ({est.allowances.transportPct || 0}%)</span><span className="mono">{formatCurrency(totals.transport, currency)}</span></div>
              <div className="row-between"><span className="text-muted">Contingency ({est.allowances.contingencyPct || 0}%)</span><span className="mono">{formatCurrency(totals.contingency, currency)}</span></div>
              <div className="row-between"><span className="text-muted">Other Expenses</span><span className="mono">{formatCurrency(totals.other, currency)}</span></div>
              <div style={{ background: 'var(--navy)', color: '#FFFFFF', borderRadius: 10, padding: '14px 16px', marginTop: 6 }} className="row-between">
                <span className="font-bold">Grand Total</span>
                <span className="font-bold mono" style={{ fontSize: 20, color: '#6EE7B7' }}>{formatCurrency(totals.grandTotal, currency)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Disclaimer />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteEstimate(deleteTarget.id)}
        title="Delete Saved Estimate"
        message={`Are you sure you want to permanently delete "${deleteTarget?.projectName}"?`}
      />
    </div>
  );
}
