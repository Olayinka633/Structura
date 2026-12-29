import React, { useMemo } from 'react';
import {
  FolderKanban,
  Activity,
  Banknote,
  Calculator,
  Plus,
  ArrowRight,
  Blocks,
  Layers,
  Grid,
  Paintbrush,
  Home,
  Wrench,
  TrendingUp,
  Clock,
  Sparkles,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { formatCurrency, formatDate, timeAgo } from '../lib/formatters';
import { StatusBadge, SampleBadge } from '../components/common/StatusBadge';
import { EmptyState } from '../components/common/EmptyState';
import { Disclaimer } from '../components/common/Disclaimer';

const CHART_COLORS = ['#102B46', '#15966B', '#2563EB', '#D97706', '#64748B', '#0EA5E9'];

const QUICK_CALCS = [
  { id: 'concrete', label: 'Concrete Volume', icon: Layers },
  { id: 'blocks', label: 'Block Quantity', icon: Blocks },
  { id: 'cement', label: 'Cement Bags', icon: Calculator },
  { id: 'steel', label: 'Reinforcement Steel', icon: Wrench },
  { id: 'flooring', label: 'Flooring & Tiles', icon: Grid },
  { id: 'painting', label: 'Painting', icon: Paintbrush },
  { id: 'roofing', label: 'Roofing Sheets', icon: Home },
];

export function Dashboard() {
  const {
    user,
    projects,
    estimates,
    calculations,
    materialPrices,
    activities,
    settings,
    navigate,
    setNewProjectModalOpen,
    loadDemoProjects,
  } = useApp();

  const currency = settings.currency || 'NGN';

  const stats = useMemo(() => {
    const activeProjects = projects.filter((p) => p.status === 'In Progress').length;
    const totalEstimated = projects.reduce((s, p) => s + (Number(p.estimatedCost) || Number(p.budget) || 0), 0);
    const totalExpenses = projects.reduce(
      (s, p) => s + (p.expenses || []).reduce((es, e) => es + (Number(e.amount) || 0), 0),
      0
    );
    const avgProgress = projects.length
      ? Math.round(projects.reduce((s, p) => s + (Number(p.progress) || 0), 0) / projects.length)
      : 0;
    return { activeProjects, totalEstimated, totalExpenses, avgProgress };
  }, [projects]);

  // 1. Project Cost Distribution (by project or estimate)
  const projectCostData = useMemo(() => {
    if (projects.length) {
      return projects.slice(0, 6).map((p) => ({
        name: p.name.length > 20 ? `${p.name.slice(0, 18)}…` : p.name,
        value: Number(p.estimatedCost) || Number(p.budget) || 0,
      }));
    }
    return [];
  }, [projects]);

  // 2. Monthly Project Expenses (aggregated from real project expenses)
  const monthlyExpenseData = useMemo(() => {
    const map = {};
    projects.forEach((p) => {
      (p.expenses || []).forEach((e) => {
        if (!e.date) return;
        const d = new Date(e.date);
        if (Number.isNaN(d.getTime())) return;
        const key = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
        map[key] = (map[key] || 0) + (Number(e.amount) || 0);
      });
    });
    return Object.entries(map).map(([month, amount]) => ({ month, amount })).slice(-6);
  }, [projects]);

  // 3. Project Progress Overview
  const progressChartData = useMemo(
    () =>
      projects.slice(0, 6).map((p) => ({
        name: p.name.length > 16 ? `${p.name.slice(0, 14)}…` : p.name,
        progress: Number(p.progress) || 0,
      })),
    [projects]
  );

  // 4. Material / Expense Category Breakdown
  const categoryBreakdown = useMemo(() => {
    const map = {};
    if (estimates.length) {
      estimates.forEach((est) => {
        (est.items || []).forEach((it) => {
          const cat = it.category || 'Other';
          map[cat] = (map[cat] || 0) + (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0);
        });
      });
    } else {
      projects.forEach((p) => {
        (p.expenses || []).forEach((e) => {
          const cat = e.category || 'General';
          map[cat] = (map[cat] || 0) + (Number(e.amount) || 0);
        });
      });
    }
    return Object.entries(map)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [estimates, projects]);

  const recentPrices = materialPrices.slice(0, 5);
  const firstName = (user?.fullName || 'Engineer').split(' ')[0];

  return (
    <div className="stack-lg">
      {/* Welcome Banner */}
      <div className="welcome-banner">
        <div>
          <span className="badge badge-green" style={{ marginBottom: 10, background: 'rgba(21,150,107,0.22)', color: '#A7F3D0', border: '1px solid rgba(110,231,183,0.3)' }}>
            STRUCTURA • {user?.role || 'Construction Workspace'}
          </span>
          <h2>Welcome back, {firstName}</h2>
          <p>
            Monitor your construction estimates, material quantities, project budgets, and Nigerian market price updates in one place. Build smarter. Estimate better.
          </p>
        </div>
        <div className="row-wrap">
          {projects.length === 0 && (
            <button
              type="button"
              className="btn btn-secondary"
              style={{ background: 'rgba(255,255,255,0.1)', borderColor: 'rgba(255,255,255,0.22)', color: '#FFFFFF' }}
              onClick={loadDemoProjects}
            >
              <Sparkles size={16} /> Load Sample Projects
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary btn-lg"
            onClick={() => setNewProjectModalOpen(true)}
          >
            <Plus size={18} /> New Project
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid-4">
        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Total Projects</span>
            <div className="stat-icon navy"><FolderKanban size={19} /></div>
          </div>
          <div className="stat-value mono">{projects.length}</div>
          <div className="stat-foot">
            <span>{stats.avgProgress}% average completion</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Active Projects</span>
            <div className="stat-icon green"><Activity size={19} /></div>
          </div>
          <div className="stat-value mono">{stats.activeProjects}</div>
          <div className="stat-foot">
            <span>Currently marked “In Progress”</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Total Estimated Value</span>
            <div className="stat-icon blue"><Banknote size={19} /></div>
          </div>
          <div className="stat-value mono">{formatCurrency(stats.totalEstimated, currency, { compact: true })}</div>
          <div className="stat-foot">
            <span>Spent so far: {formatCurrency(stats.totalExpenses, currency, { compact: true })}</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Saved Calculations</span>
            <div className="stat-icon amber"><Calculator size={19} /></div>
          </div>
          <div className="stat-value mono">{calculations.length}</div>
          <div className="stat-foot">
            <span>{estimates.length} saved cost estimate(s)</span>
          </div>
        </div>
      </div>

      {/* Quick Access Calculators */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Quick Calculator Access</h3>
            <p className="card-subtitle">Launch accurate SI-unit engineering calculators immediately</p>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate('calculators')}>
            View all 9 <ArrowRight size={15} />
          </button>
        </div>
        <div className="card-body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))', gap: 10 }}>
            {QUICK_CALCS.map((c) => {
              const Icon = c.icon;
              return (
                <button
                  key={c.id}
                  type="button"
                  className="quick-calc-btn"
                  onClick={() => navigate('calculators', { calculator: c.id })}
                >
                  <div className="quick-calc-icon"><Icon size={17} /></div>
                  <span className="font-semibold text-sm">{c.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Project Cost Distribution</h3>
              <p className="card-subtitle">Estimated value across your recorded projects</p>
            </div>
          </div>
          <div className="card-body" style={{ height: 270 }}>
            {projectCostData.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={projectCostData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={92}
                    paddingAngle={3}
                  >
                    {projectCostData.map((_, idx) => (
                      <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val) => formatCurrency(val, currency)}
                    contentStyle={{ borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-surface)', color: 'var(--text-main)' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState
                icon={FolderKanban}
                title="No project values yet"
                description="Create a project or load sample projects to visualize estimated cost distribution."
              />
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Monthly Project Expenses</h3>
              <p className="card-subtitle">Aggregated spend recorded across all projects</p>
            </div>
          </div>
          <div className="card-body" style={{ height: 270 }}>
            {monthlyExpenseData.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyExpenseData} margin={{ top: 8, right: 10, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: 'var(--text-muted)' }} />
                  <YAxis tickFormatter={(v) => formatCurrency(v, currency, { compact: true })} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} width={72} />
                  <Tooltip
                    formatter={(val) => formatCurrency(val, currency)}
                    contentStyle={{ borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-surface)', color: 'var(--text-main)' }}
                  />
                  <Bar dataKey="amount" fill="#15966B" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState
                icon={Banknote}
                title="No expenses recorded yet"
                description="Open any project to record material, labour, or site expenses."
              />
            )}
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Project Progress Overview</h3>
              <p className="card-subtitle">Completion percentage by active project</p>
            </div>
          </div>
          <div className="card-body" style={{ height: 260 }}>
            {progressChartData.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={progressChartData} layout="vertical" margin={{ top: 6, right: 20, left: 10, bottom: 6 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis type="number" domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                  <YAxis type="category" dataKey="name" width={115} tick={{ fontSize: 11.5, fill: 'var(--text-secondary)' }} />
                  <Tooltip
                    formatter={(v) => `${v}%`}
                    contentStyle={{ borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-surface)', color: 'var(--text-main)' }}
                  />
                  <Bar dataKey="progress" fill="#102B46" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState
                icon={Activity}
                title="No active project schedules"
                description="Track completion percentages from My Projects."
              />
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Material & Category Cost Breakdown</h3>
              <p className="card-subtitle">Based on saved estimates or recorded expenses</p>
            </div>
          </div>
          <div className="card-body" style={{ height: 260 }}>
            {categoryBreakdown.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryBreakdown} margin={{ top: 8, right: 10, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="name" tick={{ fontSize: 10.5, fill: 'var(--text-muted)' }} interval={0} angle={-12} textAnchor="end" height={48} />
                  <YAxis tickFormatter={(v) => formatCurrency(v, currency, { compact: true })} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} width={72} />
                  <Tooltip
                    formatter={(val) => formatCurrency(val, currency)}
                    contentStyle={{ borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-surface)', color: 'var(--text-main)' }}
                  />
                  <Bar dataKey="value" fill="#2563EB" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState
                icon={TrendingUp}
                title="No cost categories yet"
                description="Create a Cost Estimate or record project expenses to see category breakdowns."
              />
            )}
          </div>
        </div>
      </div>

      {/* Bottom Panels */}
      <div className="grid-asymmetric">
        {/* Recent Projects */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Recent Projects</h3>
              <p className="card-subtitle">Latest construction projects in your workspace</p>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate('projects')}>
              Manage all <ArrowRight size={15} />
            </button>
          </div>
          {projects.length === 0 ? (
            <div className="card-body">
              <EmptyState
                icon={FolderKanban}
                title="Start your first project"
                description="Create a project to record budgets, track site expenses, link BOQ estimates, and export PDF reports."
                action={
                  <div className="row-wrap" style={{ justifyContent: 'center' }}>
                    <button type="button" className="btn btn-primary" onClick={() => setNewProjectModalOpen(true)}>
                      <Plus size={16} /> New Project
                    </button>
                    <button type="button" className="btn btn-secondary" onClick={loadDemoProjects}>
                      Load Sample Projects
                    </button>
                  </div>
                }
              />
            </div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Project</th>
                    <th>Status</th>
                    <th>Progress</th>
                    <th className="text-right">Est. Cost</th>
                  </tr>
                </thead>
                <tbody>
                  {projects.slice(0, 5).map((p) => (
                    <tr
                      key={p.id}
                      style={{ cursor: 'pointer' }}
                      onClick={() => navigate('projects', { projectId: p.id })}
                    >
                      <td>
                        <div className="row" style={{ gap: 8 }}>
                          <span className="font-semibold">{p.name}</span>
                          {p.isSample && <SampleBadge label="Sample" />}
                        </div>
                        <div className="text-xs text-muted">{p.location} • {p.projectType}</div>
                      </td>
                      <td><StatusBadge status={p.status} /></td>
                      <td style={{ minWidth: 110 }}>
                        <div className="row" style={{ gap: 8 }}>
                          <div className="progress-bar"><div className="progress-fill" style={{ width: `${p.progress}%` }} /></div>
                          <span className="text-xs font-semibold mono">{p.progress}%</span>
                        </div>
                      </td>
                      <td className="text-right font-semibold mono">
                        {formatCurrency(p.estimatedCost || p.budget, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Recent Activities */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Recent Activity</h3>
              <p className="card-subtitle">Live audit trail of workspace actions</p>
            </div>
          </div>
          <div className="card-body">
            {activities.length === 0 ? (
              <p className="text-muted text-sm">No recent activity yet.</p>
            ) : (
              <div className="activity-list">
                {activities.slice(0, 6).map((a) => (
                  <div key={a.id} className="activity-item">
                    <div className="activity-icon"><Clock size={15} /></div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="font-semibold text-sm">{a.title}</div>
                      {a.detail && <div className="text-xs text-muted">{a.detail}</div>}
                      <div className="text-xs text-muted mt-1">{timeAgo(a.createdAt)}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Calculations & Material Price Updates */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Recent Calculations</h3>
              <p className="card-subtitle">Saved material quantity estimates</p>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate('calculators')}>
              Open calculators <ArrowRight size={15} />
            </button>
          </div>
          <div className="card-body">
            {calculations.length === 0 ? (
              <p className="text-muted text-sm">
                No calculations saved yet. Run any calculator and click “Save to History” to keep records here.
              </p>
            ) : (
              <div className="stack-sm">
                {calculations.slice(0, 5).map((c) => (
                  <div
                    key={c.id}
                    className="row-between"
                    style={{ padding: '10px 12px', background: 'var(--bg-subtle)', borderRadius: 8, border: '1px solid var(--border)' }}
                  >
                    <div>
                      <div className="font-semibold text-sm">{c.title}</div>
                      <div className="text-xs text-muted">{formatDate(c.createdAt)}</div>
                    </div>
                    <div className="font-bold text-green mono">{c.result?.primaryValue}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Material Price Updates</h3>
              <p className="card-subtitle">Latest reference & user-entered rates</p>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate('prices')}>
              View tracker <ArrowRight size={15} />
            </button>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Material</th>
                  <th>Location</th>
                  <th className="text-right">Price</th>
                </tr>
              </thead>
              <tbody>
                {recentPrices.map((m) => (
                  <tr key={m.id}>
                    <td>
                      <div className="font-semibold text-sm">{m.name}</div>
                      <div className="row mt-1" style={{ gap: 6 }}>
                        <span className="text-xs text-muted">{m.unit}</span>
                        {m.isSample && <SampleBadge label="Sample" />}
                      </div>
                    </td>
                    <td className="text-sm text-secondary">{m.location}</td>
                    <td className="text-right font-semibold mono">{formatCurrency(m.price, currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <Disclaimer />
    </div>
  );
}
