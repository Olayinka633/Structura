import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  ArrowLeft,
  Edit3,
  Trash2,
  Download,
  MapPin,
  Calendar,
  FolderKanban,
  ClipboardList,
  Wallet,
  FileText,
  Clock,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PROJECT_STATUSES, PROJECT_TYPES, NIGERIAN_LOCATIONS, ESTIMATE_CATEGORIES } from '../data/referenceData';
import { formatCurrency, formatDate, formatDateTime } from '../lib/formatters';
import { generateProjectReportPDF } from '../lib/pdfGenerator';
import { StatusBadge, SampleBadge } from '../components/common/StatusBadge';
import { EmptyState } from '../components/common/EmptyState';
import { Modal, ConfirmDialog } from '../components/common/Modal';

export function ProjectFormModal({ open, onClose, initialProject = null }) {
  const { addProject, updateProject } = useApp();
  const [form, setForm] = useState(() =>
    initialProject
      ? {
          name: initialProject.name,
          clientName: initialProject.clientName || '',
          location: initialProject.location || 'Lagos',
          projectType: initialProject.projectType || 'Residential Building',
          status: initialProject.status || 'Planning',
          progress: String(initialProject.progress ?? 0),
          budget: String(initialProject.budget ?? ''),
          estimatedCost: String(initialProject.estimatedCost ?? ''),
          startDate: initialProject.startDate || new Date().toISOString().slice(0, 10),
          targetEndDate: initialProject.targetEndDate || '',
          description: initialProject.description || '',
          notes: initialProject.notes || '',
        }
      : {
          name: '',
          clientName: '',
          location: 'Lagos',
          projectType: 'Residential Building',
          status: 'Planning',
          progress: '0',
          budget: '',
          estimatedCost: '',
          startDate: new Date().toISOString().slice(0, 10),
          targetEndDate: '',
          description: '',
          notes: '',
        }
  );
  const [error, setError] = useState('');

  React.useEffect(() => {
    if (!open) return;
    setError('');
    setForm(
      initialProject
        ? {
            name: initialProject.name,
            clientName: initialProject.clientName || '',
            location: initialProject.location || 'Lagos',
            projectType: initialProject.projectType || 'Residential Building',
            status: initialProject.status || 'Planning',
            progress: String(initialProject.progress ?? 0),
            budget: String(initialProject.budget ?? ''),
            estimatedCost: String(initialProject.estimatedCost ?? ''),
            startDate: initialProject.startDate || new Date().toISOString().slice(0, 10),
            targetEndDate: initialProject.targetEndDate || '',
            description: initialProject.description || '',
            notes: initialProject.notes || '',
          }
        : {
            name: '',
            clientName: '',
            location: 'Lagos',
            projectType: 'Residential Building',
            status: 'Planning',
            progress: '0',
            budget: '',
            estimatedCost: '',
            startDate: new Date().toISOString().slice(0, 10),
            targetEndDate: '',
            description: '',
            notes: '',
          }
    );
  }, [open, initialProject]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('Project name is required.');
      return;
    }
    const budget = Number(form.budget) || 0;
    const estimated = Number(form.estimatedCost) || budget;
    const progress = Math.min(100, Math.max(0, Number(form.progress) || 0));
    if (budget < 0 || estimated < 0) {
      setError('Budget and estimated cost cannot be negative.');
      return;
    }

    if (initialProject) {
      updateProject(
        initialProject.id,
        { ...form, budget, estimatedCost: estimated, progress },
        `Updated details for ${form.name.trim()}`
      );
    } else {
      addProject({ ...form, budget, estimatedCost: estimated, progress });
    }
    onClose?.();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialProject ? 'Edit Project Details' : 'Create New Project'}
      size="lg"
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button type="button" className="btn btn-primary" onClick={handleSubmit}>
            {initialProject ? 'Save Changes' : 'Create Project'}
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="stack-md">
        {error && <div className="form-error">{error}</div>}
        <div className="form-grid">
          <div className="form-group full">
            <label className="form-label">Project Name *</label>
            <input className="input" placeholder="e.g., Lekki 4-Bedroom Duplex Construction" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
          </div>
          <div className="form-group">
            <label className="form-label">Client / Owner Name</label>
            <input className="input" placeholder="Client or organisation" value={form.clientName} onChange={(e) => setForm((p) => ({ ...p, clientName: e.target.value }))} />
          </div>
          <div className="form-group">
            <label className="form-label">Location</label>
            <select className="select" value={form.location} onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}>
              {NIGERIAN_LOCATIONS.map((l) => <option key={l}>{l}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Project Type</label>
            <select className="select" value={form.projectType} onChange={(e) => setForm((p) => ({ ...p, projectType: e.target.value }))}>
              {PROJECT_TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <select className="select" value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}>
              {PROJECT_STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Approved Budget (₦)</label>
            <input type="number" step="any" min="0" className="input" placeholder="0" value={form.budget} onChange={(e) => setForm((p) => ({ ...p, budget: e.target.value }))} />
          </div>
          <div className="form-group">
            <label className="form-label">Estimated Cost (₦)</label>
            <input type="number" step="any" min="0" className="input" placeholder="Defaults to budget" value={form.estimatedCost} onChange={(e) => setForm((p) => ({ ...p, estimatedCost: e.target.value }))} />
          </div>
          <div className="form-group">
            <label className="form-label">Start Date</label>
            <input type="date" className="input" value={form.startDate} onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))} />
          </div>
          <div className="form-group">
            <label className="form-label">Target Completion Date</label>
            <input type="date" className="input" value={form.targetEndDate} onChange={(e) => setForm((p) => ({ ...p, targetEndDate: e.target.value }))} />
          </div>
          <div className="form-group full">
            <label className="form-label">Progress ({form.progress}%)</label>
            <input type="range" min="0" max="100" value={form.progress} onChange={(e) => setForm((p) => ({ ...p, progress: e.target.value }))} style={{ width: '100%', accentColor: 'var(--green)' }} />
          </div>
          <div className="form-group full">
            <label className="form-label">Project Description</label>
            <textarea className="textarea" placeholder="Brief scope of works..." value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
          </div>
        </div>
      </form>
    </Modal>
  );
}

export function Projects() {
  const {
    projects,
    estimates,
    selectedProjectId,
    setSelectedProjectId,
    setNewProjectModalOpen,
    updateProject,
    deleteProject,
    addProjectExpense,
    deleteProjectExpense,
    settings,
    user,
    navigate,
    loadDemoProjects,
    showToast,
  } = useApp();

  const currency = settings.currency || 'NGN';
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [editModalProject, setEditModalProject] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [detailTab, setDetailTab] = useState('overview');
  const [expForm, setExpForm] = useState({ title: '', category: 'Materials', amount: '', date: new Date().toISOString().slice(0, 10), notes: '' });
  const [expError, setExpError] = useState('');
  const [notesDraft, setNotesDraft] = useState('');

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) || null,
    [projects, selectedProjectId]
  );

  React.useEffect(() => {
    if (selectedProject) setNotesDraft(selectedProject.notes || '');
  }, [selectedProject?.id]);

  const filtered = useMemo(() => {
    return projects.filter((p) => {
      const q = search.trim().toLowerCase();
      const matchQ = !q || p.name.toLowerCase().includes(q) || p.location.toLowerCase().includes(q) || (p.clientName || '').toLowerCase().includes(q);
      const matchS = statusFilter === 'All' || p.status === statusFilter;
      return matchQ && matchS;
    });
  }, [projects, search, statusFilter]);

  // DETAIL VIEW
  if (selectedProject) {
    const expenses = selectedProject.expenses || [];
    const totalSpent = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const budget = Number(selectedProject.budget) || 0;
    const balance = budget - totalSpent;
    const burnPct = budget > 0 ? Math.min(100, Math.round((totalSpent / budget) * 100)) : 0;
    const linkedEstimates = estimates.filter((e) => e.projectId === selectedProject.id);

    const handleAddExpense = (e) => {
      e.preventDefault();
      setExpError('');
      const amt = Number(expForm.amount);
      if (!expForm.title.trim()) {
        setExpError('Enter an expense description.');
        return;
      }
      if (!Number.isFinite(amt) || amt <= 0) {
        setExpError('Enter a valid positive amount.');
        return;
      }
      addProjectExpense(selectedProject.id, { ...expForm, amount: amt });
      setExpForm({ title: '', category: 'Materials', amount: '', date: new Date().toISOString().slice(0, 10), notes: '' });
    };

    return (
      <div className="stack-lg">
        <div className="row-between">
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelectedProjectId(null)}>
            <ArrowLeft size={15} /> Back to Projects
          </button>
          <div className="row-wrap">
            <button
              type="button"
              className="btn btn-navy btn-sm"
              onClick={() => {
                generateProjectReportPDF(selectedProject, 'summary', { currency, userName: user?.fullName, linkedEstimates });
                showToast('Project summary PDF downloaded.');
              }}
            >
              <Download size={15} /> Export PDF
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditModalProject(selectedProject)}>
              <Edit3 size={15} /> Edit
            </button>
            <button type="button" className="btn btn-danger-soft btn-sm" onClick={() => setDeleteTarget(selectedProject)}>
              <Trash2 size={15} /> Delete
            </button>
          </div>
        </div>

        {/* Project Hero */}
        <div className="project-hero">
          <div className="row-between" style={{ alignItems: 'flex-start' }}>
            <div>
              <div className="row-wrap" style={{ gap: 8 }}>
                <h2 style={{ fontSize: 22 }}>{selectedProject.name}</h2>
                <StatusBadge status={selectedProject.status} />
                {selectedProject.isSample && <SampleBadge label="Sample" />}
              </div>
              <div className="row-wrap text-sm text-muted mt-2" style={{ gap: 16 }}>
                <span className="row" style={{ gap: 5 }}><MapPin size={14} /> {selectedProject.location}</span>
                <span className="row" style={{ gap: 5 }}><FolderKanban size={14} /> {selectedProject.projectType}</span>
                <span className="row" style={{ gap: 5 }}><Calendar size={14} /> Start: {formatDate(selectedProject.startDate)}</span>
              </div>
            </div>
            <div style={{ minWidth: 180 }}>
              <div className="row-between text-xs font-semibold mb-1">
                <span>Completion Progress</span>
                <span className="mono">{selectedProject.progress}%</span>
              </div>
              <div className="progress-bar" style={{ height: 10 }}>
                <div className="progress-fill" style={{ width: `${selectedProject.progress}%` }} />
              </div>
            </div>
          </div>

          <div className="grid-4 mt-4">
            <div className="result-metric">
              <div className="result-metric-label">Approved Budget</div>
              <div className="result-metric-value mono">{formatCurrency(budget, currency)}</div>
            </div>
            <div className="result-metric">
              <div className="result-metric-label">Estimated Cost</div>
              <div className="result-metric-value mono">{formatCurrency(selectedProject.estimatedCost, currency)}</div>
            </div>
            <div className="result-metric">
              <div className="result-metric-label">Recorded Expenses</div>
              <div className="result-metric-value mono">{formatCurrency(totalSpent, currency)}</div>
            </div>
            <div className="result-metric">
              <div className="result-metric-label">Budget Balance</div>
              <div className={`result-metric-value mono ${balance < 0 ? 'text-danger' : 'text-green'}`}>
                {formatCurrency(balance, currency)}
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="tabs">
          <button type="button" className={`tab-btn ${detailTab === 'overview' ? 'active' : ''}`} onClick={() => setDetailTab('overview')}><FolderKanban size={15} /> Overview</button>
          <button type="button" className={`tab-btn ${detailTab === 'expenses' ? 'active' : ''}`} onClick={() => setDetailTab('expenses')}><Wallet size={15} /> Expenses ({expenses.length})</button>
          <button type="button" className={`tab-btn ${detailTab === 'estimates' ? 'active' : ''}`} onClick={() => setDetailTab('estimates')}><ClipboardList size={15} /> Estimates ({linkedEstimates.length})</button>
          <button type="button" className={`tab-btn ${detailTab === 'notes' ? 'active' : ''}`} onClick={() => setDetailTab('notes')}><FileText size={15} /> Notes & History</button>
        </div>

        {detailTab === 'overview' && (
          <div className="grid-2">
            <div className="card">
              <div className="card-header"><h3 className="card-title">Project Summary</h3></div>
              <div className="card-body stack-sm text-sm">
                <div className="row-between"><span className="text-muted">Client</span><span className="font-semibold">{selectedProject.clientName || 'Not specified'}</span></div>
                <div className="row-between"><span className="text-muted">Project Type</span><span>{selectedProject.projectType}</span></div>
                <div className="row-between"><span className="text-muted">Location</span><span>{selectedProject.location}</span></div>
                <div className="row-between"><span className="text-muted">Target End Date</span><span>{formatDate(selectedProject.targetEndDate)}</span></div>
                <div className="row-between"><span className="text-muted">Budget Utilisation</span><span className="font-semibold mono">{burnPct}%</span></div>
                <div className="progress-bar mt-1"><div className={`progress-fill ${burnPct > 95 ? 'red' : burnPct > 75 ? 'amber' : ''}`} style={{ width: `${burnPct}%` }} /></div>
                {selectedProject.description && (
                  <p className="text-secondary mt-3" style={{ lineHeight: 1.6 }}>{selectedProject.description}</p>
                )}
              </div>
            </div>

            <div className="card">
              <div className="card-header"><h3 className="card-title">Quick Progress & Status Update</h3></div>
              <div className="card-body stack-md">
                <div className="form-group">
                  <label className="form-label">Project Status</label>
                  <select
                    className="select"
                    value={selectedProject.status}
                    onChange={(e) => updateProject(selectedProject.id, { status: e.target.value }, `Status changed to ${e.target.value}`)}
                  >
                    {PROJECT_STATUSES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Completion Progress ({selectedProject.progress}%)</label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={selectedProject.progress}
                    onChange={(e) => updateProject(selectedProject.id, { progress: Number(e.target.value) })}
                    style={{ width: '100%', accentColor: 'var(--green)' }}
                  />
                </div>
                <button type="button" className="btn btn-primary" onClick={() => navigate('estimator')}>
                  <ClipboardList size={15} /> Create Linked Cost Estimate
                </button>
              </div>
            </div>
          </div>
        )}

        {detailTab === 'expenses' && (
          <div className="stack-md">
            <form className="card" onSubmit={handleAddExpense}>
              <div className="card-header"><h3 className="card-title">Record New Expense</h3></div>
              <div className="card-body">
                {expError && <div className="form-error mb-2">{expError}</div>}
                <div className="form-grid-3">
                  <div className="form-group">
                    <label className="form-label">Expense Title *</label>
                    <input className="input" placeholder="e.g., 100 bags cement purchase" value={expForm.title} onChange={(e) => setExpForm((p) => ({ ...p, title: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Category</label>
                    <select className="select" value={expForm.category} onChange={(e) => setExpForm((p) => ({ ...p, category: e.target.value }))}>
                      <option>Materials</option>
                      <option>Labour</option>
                      <option>Equipment</option>
                      <option>Transport / Haulage</option>
                      {ESTIMATE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Amount (₦) *</label>
                    <input type="number" step="any" min="0" className="input" placeholder="0" value={expForm.amount} onChange={(e) => setExpForm((p) => ({ ...p, amount: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date</label>
                    <input type="date" className="input" value={expForm.date} onChange={(e) => setExpForm((p) => ({ ...p, date: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Notes (optional)</label>
                    <input className="input" placeholder="Receipt ref or supplier" value={expForm.notes} onChange={(e) => setExpForm((p) => ({ ...p, notes: e.target.value }))} />
                  </div>
                  <div className="form-group" style={{ justifyContent: 'flex-end' }}>
                    <button type="submit" className="btn btn-primary" style={{ height: 39 }}><Plus size={15} /> Record Expense</button>
                  </div>
                </div>
              </div>
            </form>

            <div className="card">
              <div className="card-header"><h3 className="card-title">Recorded Expenses ({expenses.length})</h3></div>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Description</th>
                      <th>Category</th>
                      <th className="text-right">Amount</th>
                      <th className="text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {expenses.length === 0 ? (
                      <tr><td colSpan={5} style={{ textAlign: 'center', padding: 28 }} className="text-muted">No expenses recorded for this project yet.</td></tr>
                    ) : (
                      expenses.map((exp) => (
                        <tr key={exp.id}>
                          <td className="text-sm">{formatDate(exp.date)}</td>
                          <td>
                            <div className="font-semibold">{exp.title}</div>
                            {exp.notes && <div className="text-xs text-muted">{exp.notes}</div>}
                          </td>
                          <td><span className="badge badge-slate">{exp.category}</span></td>
                          <td className="text-right font-bold mono">{formatCurrency(exp.amount, currency)}</td>
                          <td className="text-right">
                            <button type="button" className="btn btn-ghost btn-icon text-danger" onClick={() => deleteProjectExpense(selectedProject.id, exp.id)}>
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {detailTab === 'estimates' && (
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Linked Cost Estimates</h3>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => navigate('estimator')}>
                <Plus size={14} /> New Estimate
              </button>
            </div>
            <div className="card-body">
              {linkedEstimates.length === 0 ? (
                <p className="text-sm text-muted">
                  No estimates are linked to this project yet. In the Cost Estimator, select this project in the “Link to Existing Project” dropdown.
                </p>
              ) : (
                <div className="stack-sm">
                  {linkedEstimates.map((est) => (
                    <div key={est.id} className="row-between" style={{ padding: 14, background: 'var(--bg-subtle)', borderRadius: 10, border: '1px solid var(--border)' }}>
                      <div>
                        <div className="font-bold">{est.projectName}</div>
                        <div className="text-xs text-muted">{est.items?.length || 0} items • Updated {formatDate(est.updatedAt)}</div>
                      </div>
                      <div className="row">
                        <span className="font-bold text-green mono">{formatCurrency(est.grandTotal, currency)}</span>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => navigate('estimator', { estimateId: est.id })}>Open</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {detailTab === 'notes' && (
          <div className="grid-2">
            <div className="card">
              <div className="card-header"><h3 className="card-title">Project Notes</h3></div>
              <div className="card-body stack-md">
                <textarea className="textarea" style={{ minHeight: 160 }} placeholder="Record site observations, milestones, contractor phone numbers, or design changes..." value={notesDraft} onChange={(e) => setNotesDraft(e.target.value)} />
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => updateProject(selectedProject.id, { notes: notesDraft }, 'Updated project notes')}
                >
                  Save Notes
                </button>
              </div>
            </div>
            <div className="card">
              <div className="card-header"><h3 className="card-title">Activity History</h3></div>
              <div className="card-body">
                {(selectedProject.history || []).length === 0 ? (
                  <p className="text-sm text-muted">No history entries yet.</p>
                ) : (
                  <div className="activity-list">
                    {selectedProject.history.map((h) => (
                      <div key={h.id} className="activity-item">
                        <div className="activity-icon"><Clock size={14} /></div>
                        <div>
                          <div className="text-sm font-semibold">{h.text}</div>
                          <div className="text-xs text-muted">{formatDateTime(h.date)}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        <ProjectFormModal open={Boolean(editModalProject)} onClose={() => setEditModalProject(null)} initialProject={editModalProject} />
        <ConfirmDialog
          open={Boolean(deleteTarget)}
          onClose={() => setDeleteTarget(null)}
          onConfirm={() => deleteProject(deleteTarget.id)}
          title="Delete Project"
          message={`Permanently delete "${deleteTarget?.name}" and all recorded expenses? This action cannot be undone.`}
        />
      </div>
    );
  }

  // LIST VIEW
  return (
    <div className="stack-lg">
      <div className="row-between">
        <div className="row-wrap" style={{ flex: 1 }}>
          <div className="search-box" style={{ minWidth: 230, flex: '1 1 240px', maxWidth: 340 }}>
            <Search size={16} />
            <input className="input" placeholder="Search projects or clients..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="select" style={{ width: 170 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="All">All Statuses</option>
            {PROJECT_STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setNewProjectModalOpen(true)}>
          <Plus size={16} /> New Project
        </button>
      </div>

      {projects.length === 0 ? (
        <div className="card">
          <div className="card-body">
            <EmptyState
              icon={FolderKanban}
              title="No projects yet"
              description="Create your first construction project to track budgets, record site expenses, monitor progress, and export reports."
              action={
                <div className="row-wrap" style={{ justifyContent: 'center' }}>
                  <button type="button" className="btn btn-primary" onClick={() => setNewProjectModalOpen(true)}>
                    <Plus size={16} /> Create Project
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={loadDemoProjects}>
                    Load Sample Projects
                  </button>
                </div>
              }
            />
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card"><div className="card-body text-muted text-sm" style={{ textAlign: 'center', padding: 36 }}>No projects match your current search or filter.</div></div>
      ) : (
        <div className="grid-3">
          {filtered.map((p) => {
            const spent = (p.expenses || []).reduce((s, e) => s + (Number(e.amount) || 0), 0);
            return (
              <div key={p.id} className="card" style={{ display: 'flex', flexDirection: 'column' }}>
                <div className="card-body" style={{ flex: 1 }}>
                  <div className="row-between" style={{ alignItems: 'flex-start', gap: 8 }}>
                    <StatusBadge status={p.status} />
                    {p.isSample && <SampleBadge label="Sample" />}
                  </div>
                  <h3 style={{ fontSize: 16, marginTop: 12, cursor: 'pointer' }} onClick={() => setSelectedProjectId(p.id)}>
                    {p.name}
                  </h3>
                  <div className="text-xs text-muted mt-1">{p.location} • {p.projectType}</div>

                  <div className="mt-4">
                    <div className="row-between text-xs mb-1">
                      <span className="text-muted font-semibold">Progress</span>
                      <span className="font-bold mono">{p.progress}%</span>
                    </div>
                    <div className="progress-bar"><div className="progress-fill" style={{ width: `${p.progress}%` }} /></div>
                  </div>

                  <div className="grid-2 mt-4" style={{ gap: 10 }}>
                    <div style={{ background: 'var(--bg-subtle)', padding: '9px 11px', borderRadius: 8 }}>
                      <div className="text-xs text-muted">Budget</div>
                      <div className="font-bold text-sm mono">{formatCurrency(p.budget, currency, { compact: true })}</div>
                    </div>
                    <div style={{ background: 'var(--bg-subtle)', padding: '9px 11px', borderRadius: 8 }}>
                      <div className="text-xs text-muted">Spent</div>
                      <div className="font-bold text-sm mono">{formatCurrency(spent, currency, { compact: true })}</div>
                    </div>
                  </div>
                </div>
                <div className="card-footer">
                  <button type="button" className="btn btn-navy btn-sm" onClick={() => setSelectedProjectId(p.id)}>Open Project</button>
                  <div className="row" style={{ gap: 4 }}>
                    <button type="button" className="btn btn-ghost btn-icon" onClick={() => setEditModalProject(p)} title="Edit"><Edit3 size={14} /></button>
                    <button type="button" className="btn btn-ghost btn-icon text-danger" onClick={() => setDeleteTarget(p)} title="Delete"><Trash2 size={14} /></button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ProjectFormModal open={Boolean(editModalProject)} onClose={() => setEditModalProject(null)} initialProject={editModalProject} />
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteProject(deleteTarget.id)}
        title="Delete Project"
        message={`Permanently delete "${deleteTarget?.name}" and its recorded expenses?`}
      />
    </div>
  );
}
