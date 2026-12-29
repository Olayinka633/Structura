import React, { useState } from 'react';
import {
  FileBarChart2,
  ClipboardList,
  Calculator,
  Wallet,
  Receipt,
  TrendingUp,
  FolderKanban,
  Download,
  Eye,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatCurrency, formatDate } from '../lib/formatters';
import {
  generateEstimatePDF,
  generateProjectReportPDF,
  generateCalculationsPDF,
  generateMaterialPricesPDF,
} from '../lib/pdfGenerator';
import { Disclaimer } from '../components/common/Disclaimer';

const REPORT_TYPES = [
  { id: 'estimate', title: 'Construction Cost Estimate', desc: 'Complete BOQ item list, unit prices, allowances & grand total.', icon: ClipboardList },
  { id: 'quantities', title: 'Material Quantities Report', desc: 'All saved engineering calculations with formulas & assumptions.', icon: Calculator },
  { id: 'budget', title: 'Project Budget Report', desc: 'Approved budget vs estimated cost and linked estimates.', icon: Wallet },
  { id: 'expenses', title: 'Project Expenses Report', desc: 'Chronological expense ledger by trade category.', icon: Receipt },
  { id: 'prices', title: 'Material Price Comparison', desc: 'Nigerian construction rates clearly labelled by source type.', icon: TrendingUp },
  { id: 'summary', title: 'Executive Project Summary', desc: 'High-level overview of progress, budget, expenses & notes.', icon: FolderKanban },
];

export function Reports() {
  const {
    projects,
    estimates,
    calculations,
    materialPrices,
    settings,
    user,
    logActivity,
    showToast,
  } = useApp();

  const currency = settings.currency || 'NGN';
  const [selectedType, setSelectedType] = useState('estimate');
  const [selectedProjectId, setSelectedProjectId] = useState(projects[0]?.id || '');
  const [selectedEstimateId, setSelectedEstimateId] = useState(estimates[0]?.id || '');

  const activeProject = projects.find((p) => p.id === selectedProjectId) || projects[0] || null;
  const activeEstimate = estimates.find((e) => e.id === selectedEstimateId) || estimates[0] || null;

  const handleGenerate = () => {
    const opts = { currency, userName: user?.fullName };

    if (selectedType === 'estimate') {
      if (!activeEstimate) {
        showToast('Save a cost estimate first in Cost Estimator to export it.', 'warning');
        return;
      }
      generateEstimatePDF(activeEstimate, opts);
      logActivity('report', 'Exported Cost Estimate PDF', activeEstimate.projectName);
      showToast('Cost estimate PDF downloaded.');
      return;
    }

    if (selectedType === 'quantities') {
      if (!calculations.length) {
        showToast('Save at least one calculation from Calculators first.', 'warning');
        return;
      }
      generateCalculationsPDF(calculations, opts);
      logActivity('report', 'Exported Material Quantities PDF', `${calculations.length} record(s)`);
      showToast('Material quantities PDF downloaded.');
      return;
    }

    if (selectedType === 'prices') {
      generateMaterialPricesPDF(materialPrices, opts);
      logActivity('report', 'Exported Material Price Report PDF', `${materialPrices.length} material(s)`);
      showToast('Material price comparison PDF downloaded.');
      return;
    }

    // budget | expenses | summary
    if (!activeProject) {
      showToast('Create a project first in My Projects to generate this report.', 'warning');
      return;
    }
    const linkedEstimates = estimates.filter((e) => e.projectId === activeProject.id);
    generateProjectReportPDF(activeProject, selectedType, { ...opts, linkedEstimates });
    logActivity('report', `Exported Project ${selectedType} PDF`, activeProject.name);
    showToast(`Project ${selectedType} PDF downloaded.`);
  };

  return (
    <div className="stack-lg">
      {/* Report Type Selector Grid */}
      <div className="grid-3">
        {REPORT_TYPES.map((r) => {
          const Icon = r.icon;
          const active = selectedType === r.id;
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => setSelectedType(r.id)}
              className="card"
              style={{
                textAlign: 'left',
                padding: 18,
                cursor: 'pointer',
                border: active ? '2px solid var(--green)' : '1px solid var(--border)',
                background: active ? 'var(--green-soft)' : 'var(--bg-surface)',
              }}
            >
              <div className="row" style={{ gap: 10, marginBottom: 8 }}>
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 8,
                    background: active ? 'var(--green)' : 'var(--bg-subtle)',
                    color: active ? '#FFFFFF' : 'var(--navy)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Icon size={18} />
                </div>
                <div className="font-bold">{r.title}</div>
              </div>
              <p className="text-xs text-muted" style={{ lineHeight: 1.5 }}>{r.desc}</p>
            </button>
          );
        })}
      </div>

      {/* Config & Live Preview */}
      <div className="grid-asymmetric">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title"><Eye size={16} /> Report Preview</h3>
            <span className="badge badge-navy">A4 Print-Ready PDF</span>
          </div>
          <div className="card-body">
            <div className="report-preview">
              <div style={{ background: '#102B46', color: '#FFFFFF', padding: '16px 20px', borderRadius: 6, borderBottom: '3px solid #15966B', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
                <div>
                  <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: '0.06em' }}>STRUCTURA</div>
                  <div style={{ fontSize: 11, color: '#CBD5E1' }}>Build smarter. Estimate better.</div>
                </div>
                <div style={{ textAlign: 'right', fontSize: 11, color: '#CBD5E1' }}>
                  <div>Generated: {formatDate(new Date().toISOString())}</div>
                  <div>Prepared by: {user?.fullName || 'Engineer'}</div>
                </div>
              </div>

              <h3 style={{ fontSize: 16, marginBottom: 4 }}>
                {REPORT_TYPES.find((r) => r.id === selectedType)?.title}
              </h3>

              {selectedType === 'estimate' && (
                activeEstimate ? (
                  <div>
                    <p style={{ color: '#64748B', fontSize: 12, marginBottom: 12 }}>
                      {activeEstimate.projectName} • {activeEstimate.location} • {activeEstimate.items?.length || 0} line items
                    </p>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                      <thead>
                        <tr style={{ background: '#F1F5F9', textAlign: 'left' }}>
                          <th style={{ padding: 7 }}>Category</th>
                          <th style={{ padding: 7 }}>Description</th>
                          <th style={{ padding: 7, textAlign: 'right' }}>Qty</th>
                          <th style={{ padding: 7, textAlign: 'right' }}>Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(activeEstimate.items || []).slice(0, 6).map((it) => (
                          <tr key={it.id} style={{ borderBottom: '1px solid #E2E8F0' }}>
                            <td style={{ padding: 7 }}>{it.category}</td>
                            <td style={{ padding: 7 }}>{it.description}</td>
                            <td style={{ padding: 7, textAlign: 'right' }}>{it.quantity} {it.unit}</td>
                            <td style={{ padding: 7, textAlign: 'right', fontWeight: 600 }}>
                              {formatCurrency((Number(it.quantity) || 0) * (Number(it.unitPrice) || 0), currency)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <div style={{ textAlign: 'right', marginTop: 12, fontWeight: 800, color: '#102B46', fontSize: 15 }}>
                      Grand Total: {formatCurrency(activeEstimate.grandTotal, currency)}
                    </div>
                  </div>
                ) : <p style={{ color: '#64748B', fontSize: 13 }}>No saved estimates available yet. Create one in Cost Estimator to preview and export.</p>
              )}

              {selectedType === 'quantities' && (
                calculations.length ? (
                  <div style={{ display: 'grid', gap: 8 }}>
                    {calculations.slice(0, 6).map((c) => (
                      <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 10px', background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 6 }}>
                        <div>
                          <div style={{ fontWeight: 600 }}>{c.title}</div>
                          <div style={{ fontSize: 11, color: '#64748B' }}>{c.formula}</div>
                        </div>
                        <div style={{ fontWeight: 700, color: '#15966B' }}>{c.result?.primaryValue}</div>
                      </div>
                    ))}
                  </div>
                ) : <p style={{ color: '#64748B', fontSize: 13 }}>No saved calculations yet. Save results from the Calculators centre.</p>
              )}

              {selectedType === 'prices' && (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                  <thead>
                    <tr style={{ background: '#F1F5F9', textAlign: 'left' }}>
                      <th style={{ padding: 7 }}>Material</th>
                      <th style={{ padding: 7 }}>Location</th>
                      <th style={{ padding: 7 }}>Source</th>
                      <th style={{ padding: 7, textAlign: 'right' }}>Price</th>
                    </tr>
                  </thead>
                  <tbody>
                    {materialPrices.slice(0, 7).map((m) => (
                      <tr key={m.id} style={{ borderBottom: '1px solid #E2E8F0' }}>
                        <td style={{ padding: 7 }}>{m.name}</td>
                        <td style={{ padding: 7 }}>{m.location}</td>
                        <td style={{ padding: 7 }}>{m.isSample ? 'Sample Ref.' : 'User Entry'}</td>
                        <td style={{ padding: 7, textAlign: 'right', fontWeight: 600 }}>{formatCurrency(m.price, currency)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {['budget', 'expenses', 'summary'].includes(selectedType) && (
                activeProject ? (
                  <div>
                    <p style={{ color: '#64748B', fontSize: 12, marginBottom: 12 }}>
                      {activeProject.name} • {activeProject.location} • Status: {activeProject.status} • Progress: {activeProject.progress}%
                    </p>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                      <div style={{ background: '#F8FAFC', padding: 10, borderRadius: 6, border: '1px solid #E2E8F0' }}>
                        <div style={{ fontSize: 11, color: '#64748B' }}>Budget</div>
                        <div style={{ fontWeight: 700 }}>{formatCurrency(activeProject.budget, currency)}</div>
                      </div>
                      <div style={{ background: '#F8FAFC', padding: 10, borderRadius: 6, border: '1px solid #E2E8F0' }}>
                        <div style={{ fontSize: 11, color: '#64748B' }}>Estimated Cost</div>
                        <div style={{ fontWeight: 700 }}>{formatCurrency(activeProject.estimatedCost, currency)}</div>
                      </div>
                      <div style={{ background: '#F8FAFC', padding: 10, borderRadius: 6, border: '1px solid #E2E8F0' }}>
                        <div style={{ fontSize: 11, color: '#64748B' }}>Expenses ({(activeProject.expenses || []).length})</div>
                        <div style={{ fontWeight: 700 }}>
                          {formatCurrency((activeProject.expenses || []).reduce((s, e) => s + (Number(e.amount) || 0), 0), currency)}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : <p style={{ color: '#64748B', fontSize: 13 }}>No projects yet. Create one in My Projects to generate project reports.</p>
              )}

              <p style={{ fontSize: 10.5, color: '#64748B', marginTop: 18, fontStyle: 'italic', borderTop: '1px solid #E2E8F0', paddingTop: 10 }}>
                Note: Preliminary planning report generated by STRUCTURA. PDF output uses standard currency codes (e.g. NGN) for universal viewer compatibility.
              </p>
            </div>
          </div>
        </div>

        {/* Export Controls */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title"><FileBarChart2 size={16} /> Export Configuration</h3>
          </div>
          <div className="card-body stack-md">
            {selectedType === 'estimate' && (
              <div className="form-group">
                <label className="form-label">Select Saved Estimate</label>
                <select className="select" value={selectedEstimateId} onChange={(e) => setSelectedEstimateId(e.target.value)}>
                  {estimates.length === 0 && <option value="">No saved estimates</option>}
                  {estimates.map((e) => <option key={e.id} value={e.id}>{e.projectName}</option>)}
                </select>
              </div>
            )}

            {['budget', 'expenses', 'summary'].includes(selectedType) && (
              <div className="form-group">
                <label className="form-label">Select Project</label>
                <select className="select" value={selectedProjectId} onChange={(e) => setSelectedProjectId(e.target.value)}>
                  {projects.length === 0 && <option value="">No projects yet</option>}
                  {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
            )}

            <div className="result-metric">
              <div className="result-metric-label">Output Format</div>
              <div className="result-metric-value">Branded A4 PDF (jsPDF)</div>
            </div>
            <div className="result-metric">
              <div className="result-metric-label">Currency</div>
              <div className="result-metric-value">{currency}</div>
            </div>
            <div className="result-metric">
              <div className="result-metric-label">Prepared By</div>
              <div className="result-metric-value">{user?.fullName || 'Engineer'}</div>
            </div>

            <button type="button" className="btn btn-primary btn-lg w-full" onClick={handleGenerate}>
              <Download size={17} /> Generate & Download PDF
            </button>
          </div>
        </div>
      </div>

      <Disclaimer />
    </div>
  );
}
