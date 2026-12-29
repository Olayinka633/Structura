import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  RotateCcw,
  Download,
  TrendingUp,
  Info,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { MATERIAL_CATEGORIES, NIGERIAN_LOCATIONS } from '../data/referenceData';
import { formatCurrency, formatDate } from '../lib/formatters';
import { generateMaterialPricesPDF } from '../lib/pdfGenerator';
import { Modal, ConfirmDialog } from '../components/common/Modal';
import { SampleBadge } from '../components/common/StatusBadge';

const EMPTY_FORM = {
  name: '',
  category: 'Cement',
  unit: '50 kg bag',
  price: '',
  supplier: '',
  location: 'Lagos',
};

export function MaterialPrices() {
  const {
    materialPrices,
    addMaterialPrice,
    updateMaterialPrice,
    deleteMaterialPrice,
    resetSamplePrices,
    settings,
    user,
    showToast,
  } = useApp();

  const currency = settings.currency || 'NGN';
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [locationFilter, setLocationFilter] = useState('All');
  const [selectedForChart, setSelectedForChart] = useState(materialPrices[0]?.id || null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const filtered = useMemo(() => {
    return materialPrices.filter((m) => {
      const q = search.trim().toLowerCase();
      const matchQ = !q || m.name.toLowerCase().includes(q) || m.supplier.toLowerCase().includes(q) || m.category.toLowerCase().includes(q);
      const matchC = categoryFilter === 'All' || m.category === categoryFilter;
      const matchL = locationFilter === 'All' || m.location === locationFilter;
      return matchQ && matchC && matchL;
    });
  }, [materialPrices, search, categoryFilter, locationFilter]);

  const activeMaterial = useMemo(
    () => materialPrices.find((m) => m.id === selectedForChart) || filtered[0] || null,
    [materialPrices, selectedForChart, filtered]
  );

  const comparisonData = useMemo(() => {
    const cat = activeMaterial?.category || 'Cement';
    return materialPrices
      .filter((m) => m.category === cat)
      .slice(0, 8)
      .map((m) => ({
        name: `${m.location} (${m.name.slice(0, 14)}${m.name.length > 14 ? '…' : ''})`,
        price: Number(m.price) || 0,
      }));
  }, [materialPrices, activeMaterial]);

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      name: item.name,
      category: item.category,
      unit: item.unit,
      price: String(item.price),
      supplier: item.supplier,
      location: item.location,
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    const numPrice = Number(form.price);
    if (!form.name.trim()) {
      setFormError('Material name is required.');
      return;
    }
    if (!form.unit.trim()) {
      setFormError('Unit is required (e.g., 50 kg bag, trip, pcs).');
      return;
    }
    if (!Number.isFinite(numPrice) || numPrice <= 0) {
      setFormError('Enter a valid positive unit price in Naira.');
      return;
    }

    if (editing) {
      updateMaterialPrice(editing.id, {
        name: form.name.trim(),
        category: form.category,
        unit: form.unit.trim(),
        price: numPrice,
        supplier: form.supplier.trim() || 'Manual User Entry',
        location: form.location,
      });
    } else {
      addMaterialPrice({ ...form, price: numPrice });
    }
    setModalOpen(false);
  };

  const handleExportPDF = () => {
    generateMaterialPricesPDF(filtered, { currency, userName: user?.fullName });
    showToast('Material price comparison PDF downloaded.');
  };

  return (
    <div className="stack-lg">
      {/* Honest Data Notice */}
      <div className="info-box">
        <Info size={18} />
        <div>
          <strong>Market Data Transparency: </strong>
          Entries tagged <strong>Sample Reference</strong> are illustrative placeholder rates only — NOT live verified market quotes. Add or edit entries using verified supplier quotations for your location. The schema supports future live supplier API integrations.
        </div>
      </div>

      {/* Action Row */}
      <div className="row-between">
        <div className="row-wrap" style={{ flex: 1 }}>
          <div className="search-box" style={{ minWidth: 230, flex: '1 1 240px', maxWidth: 340 }}>
            <Search size={16} />
            <input className="input" placeholder="Search materials or suppliers..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="select" style={{ width: 190 }} value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            <option value="All">All Categories</option>
            {MATERIAL_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <select className="select" style={{ width: 170 }} value={locationFilter} onChange={(e) => setLocationFilter(e.target.value)}>
            <option value="All">All Locations</option>
            {NIGERIAN_LOCATIONS.map((l) => <option key={l}>{l}</option>)}
          </select>
        </div>

        <div className="row-wrap">
          <button type="button" className="btn btn-secondary btn-sm" onClick={resetSamplePrices}>
            <RotateCcw size={14} /> Restore Samples
          </button>
          <button type="button" className="btn btn-navy btn-sm" onClick={handleExportPDF}>
            <Download size={14} /> Export PDF
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={openAdd}>
            <Plus size={15} /> Add Material Price
          </button>
        </div>
      </div>

      {/* Charts: Historical Trend & Category Comparison */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title"><TrendingUp size={16} /> Price History Trend</h3>
              <p className="card-subtitle">
                {activeMaterial ? `${activeMaterial.name} — ${activeMaterial.location} (${activeMaterial.isSample ? 'Illustrative Sample' : 'User Tracked'})` : 'Select a row below to inspect'}
              </p>
            </div>
          </div>
          <div className="card-body" style={{ height: 250 }}>
            {activeMaterial?.history?.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={activeMaterial.history} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: 'var(--text-muted)' }} />
                  <YAxis tickFormatter={(v) => formatCurrency(v, currency, { compact: true })} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} width={72} />
                  <Tooltip
                    formatter={(val) => formatCurrency(val, currency)}
                    contentStyle={{ borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-surface)', color: 'var(--text-main)' }}
                  />
                  <Line type="monotone" dataKey="price" stroke="#15966B" strokeWidth={2.5} dot={{ r: 4, fill: '#102B46' }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ paddingTop: 80, textAlign: 'center' }} className="text-muted text-sm">
                Update this item's price over time to build a historical chart.
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Location & Item Price Comparison</h3>
              <p className="card-subtitle">Comparing category: {activeMaterial?.category || 'Cement'}</p>
            </div>
          </div>
          <div className="card-body" style={{ height: 250 }}>
            {comparisonData.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={comparisonData} margin={{ top: 8, right: 16, left: 0, bottom: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="name" tick={{ fontSize: 10.5, fill: 'var(--text-muted)' }} interval={0} angle={-10} textAnchor="end" height={46} />
                  <YAxis tickFormatter={(v) => formatCurrency(v, currency, { compact: true })} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} width={72} />
                  <Tooltip
                    formatter={(val) => formatCurrency(val, currency)}
                    contentStyle={{ borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-surface)', color: 'var(--text-main)' }}
                  />
                  <Bar dataKey="price" fill="#102B46" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ paddingTop: 80, textAlign: 'center' }} className="text-muted text-sm">No comparison items available.</div>
            )}
          </div>
        </div>
      </div>

      {/* Price Table */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Material Price Directory ({filtered.length})</h3>
            <p className="card-subtitle">Click any row to inspect its price trend and category comparison above</p>
          </div>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Material Name</th>
                <th>Category</th>
                <th>Unit</th>
                <th className="text-right">Price</th>
                <th>Supplier / Source</th>
                <th>Location</th>
                <th>Updated</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: 36 }} className="text-muted">
                    No material prices match your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((m) => (
                  <tr
                    key={m.id}
                    onClick={() => setSelectedForChart(m.id)}
                    style={{
                      cursor: 'pointer',
                      background: activeMaterial?.id === m.id ? 'var(--green-soft)' : undefined,
                    }}
                  >
                    <td>
                      <div className="font-semibold">{m.name}</div>
                      <div className="mt-1">
                        {m.isSample ? (
                          <SampleBadge label="Sample Reference" />
                        ) : (
                          <span className="badge badge-green">User Entry</span>
                        )}
                      </div>
                    </td>
                    <td><span className="badge badge-slate">{m.category}</span></td>
                    <td className="text-sm">{m.unit}</td>
                    <td className="text-right font-bold mono">{formatCurrency(m.price, currency)}</td>
                    <td className="text-sm text-secondary">{m.supplier}</td>
                    <td className="text-sm">{m.location}</td>
                    <td className="text-xs text-muted">{formatDate(m.updatedAt)}</td>
                    <td className="text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="row" style={{ justifyContent: 'flex-end', gap: 4 }}>
                        <button type="button" className="btn btn-ghost btn-icon" onClick={() => openEdit(m)} title="Edit price"><Edit3 size={14} /></button>
                        <button type="button" className="btn btn-ghost btn-icon text-danger" onClick={() => setDeleteTarget(m)} title="Delete price"><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Price Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Update Material Price' : 'Add Manual Material Price'}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="button" className="btn btn-primary" onClick={handleSave}>{editing ? 'Save Changes' : 'Add Price Entry'}</button>
          </>
        }
      >
        <form onSubmit={handleSave} className="stack-md">
          {formError && <div className="form-error">{formError}</div>}
          <div className="form-grid">
            <div className="form-group full">
              <label className="form-label">Material Name *</label>
              <input className="input" placeholder="e.g., Dangote 3X Cement 42.5N" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Category</label>
              <select className="select" value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}>
                {MATERIAL_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Unit *</label>
              <input className="input" placeholder="e.g., 50 kg bag, trip (10t)" value={form.unit} onChange={(e) => setForm((p) => ({ ...p, unit: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Unit Price (₦ NGN) *</label>
              <input type="number" step="any" min="0" className="input" placeholder="e.g., 9200" value={form.price} onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Location</label>
              <select className="select" value={form.location} onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}>
                {NIGERIAN_LOCATIONS.map((l) => <option key={l}>{l}</option>)}
              </select>
            </div>
            <div className="form-group full">
              <label className="form-label">Supplier / Source</label>
              <input className="input" placeholder="e.g., Verified dealer quote — Ikeja" value={form.supplier} onChange={(e) => setForm((p) => ({ ...p, supplier: e.target.value }))} />
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteMaterialPrice(deleteTarget.id)}
        title="Delete Material Price"
        message={`Remove "${deleteTarget?.name}" (${deleteTarget?.location}) from your price list?`}
      />
    </div>
  );
}
