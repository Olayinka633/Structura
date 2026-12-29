import React, { useState, useRef, useEffect } from 'react';
import { Menu, Bell, Plus, CheckCheck, Calculator, ClipboardList, FolderKanban, TrendingUp, User, MessageSquare } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { timeAgo } from '../../lib/formatters';

const PAGE_META = {
  dashboard: { title: 'Dashboard', subtitle: 'Overview of your construction projects, estimates, and material updates' },
  calculators: { title: 'Construction Calculators', subtitle: '9 engineering & material quantity calculators with formulas and assumptions' },
  estimator: { title: 'Cost Estimator', subtitle: 'Build detailed bills of quantities with allowances and automatic totals' },
  prices: { title: 'Material Prices', subtitle: 'Track and compare Nigerian construction market material rates' },
  projects: { title: 'My Projects', subtitle: 'Manage budgets, expenses, progress, and project documentation' },
  reports: { title: 'Reports Centre', subtitle: 'Preview and export branded PDF reports ready for printing or sharing' },
  settings: { title: 'Settings', subtitle: 'Manage your profile, currency, units, notifications, and appearance' },
  help: { title: 'Help and Support', subtitle: 'FAQs, estimation guides, formulas reference, and feedback' },
};

const ACTIVITY_ICON = {
  calculation: Calculator,
  estimate: ClipboardList,
  project: FolderKanban,
  expense: FolderKanban,
  price: TrendingUp,
  account: User,
  support: MessageSquare,
};

export function Topbar({ onOpenMobile }) {
  const {
    activePage,
    activities,
    markAllRead,
    markActivityRead,
    isSupabaseConfigured,
    cloudSyncing,
    setNewProjectModalOpen,
  } = useApp();

  const [notifOpen, setNotifOpen] = useState(false);
  const popRef = useRef(null);

  const unreadCount = activities.filter((a) => !a.read).length;
  const meta = PAGE_META[activePage] || PAGE_META.dashboard;

  useEffect(() => {
    const onOutside = (e) => {
      if (popRef.current && !popRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={onOpenMobile}
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>
        <div className="topbar-title-group">
          <h1 className="topbar-title">{meta.title}</h1>
          <p className="topbar-subtitle">{meta.subtitle}</p>
        </div>
      </div>

      <div className="topbar-right">
        <div className="sync-pill" title={isSupabaseConfigured ? 'Connected to Supabase backend' : 'Saved locally in your browser (Supabase ready)'}>
          <span className={`sync-dot ${isSupabaseConfigured ? 'online' : ''}`} />
          <span>{cloudSyncing ? 'Syncing…' : isSupabaseConfigured ? 'Supabase Cloud' : 'Local Workspace'}</span>
        </div>

        <div style={{ position: 'relative' }} ref={popRef}>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setNotifOpen((o) => !o)}
            aria-label="Notifications"
          >
            <Bell size={18} />
            {unreadCount > 0 && <span className="notif-count">{unreadCount > 9 ? '9+' : unreadCount}</span>}
          </button>

          {notifOpen && (
            <div className="notif-popover">
              <div className="notif-popover-header">
                <div>
                  <div className="font-bold">Notifications</div>
                  <div className="text-xs text-muted">{unreadCount} unread update(s)</div>
                </div>
                {unreadCount > 0 && (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={markAllRead}>
                    <CheckCheck size={14} /> Mark all read
                  </button>
                )}
              </div>
              <div className="notif-list">
                {activities.length === 0 ? (
                  <div style={{ padding: 24, textAlign: 'center' }} className="text-muted text-sm">
                    No notifications yet.
                  </div>
                ) : (
                  activities.slice(0, 12).map((a) => {
                    const Icon = ACTIVITY_ICON[a.type] || Bell;
                    return (
                      <div
                        key={a.id}
                        className={`notif-item ${!a.read ? 'unread' : ''}`}
                        onClick={() => markActivityRead(a.id)}
                      >
                        <span className="notif-dot" />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div className="row" style={{ gap: 6 }}>
                            <Icon size={13} className="text-muted" />
                            <span className="font-semibold text-sm">{a.title}</span>
                          </div>
                          {a.detail && <div className="text-xs text-muted mt-1">{a.detail}</div>}
                          <div className="text-xs text-muted mt-1">{timeAgo(a.createdAt)}</div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => setNewProjectModalOpen(true)}
        >
          <Plus size={16} />
          <span className="hide-mobile">New Project</span>
        </button>
      </div>
    </header>
  );
}
