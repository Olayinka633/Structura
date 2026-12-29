import React from 'react';
import {
  LayoutDashboard,
  Calculator,
  ClipboardList,
  TrendingUp,
  FolderKanban,
  FileBarChart2,
  Settings,
  HelpCircle,
  ChevronLeft,
  ChevronRight,
  LogOut,
  X,
} from 'lucide-react';
import { StructuraLogo } from '../common/Icons';
import { useApp } from '../../context/AppContext';
import { getInitials } from '../../lib/formatters';

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'main' },
  { id: 'calculators', label: 'Calculators', icon: Calculator, group: 'main', badge: '9' },
  { id: 'estimator', label: 'Cost Estimator', icon: ClipboardList, group: 'main' },
  { id: 'prices', label: 'Material Prices', icon: TrendingUp, group: 'main' },
  { id: 'projects', label: 'My Projects', icon: FolderKanban, group: 'main' },
  { id: 'reports', label: 'Reports', icon: FileBarChart2, group: 'main' },
  { id: 'settings', label: 'Settings', icon: Settings, group: 'support' },
  { id: 'help', label: 'Help and Support', icon: HelpCircle, group: 'support' },
];

export function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onCloseMobile }) {
  const { activePage, navigate, user, signOut, projects } = useApp();

  const handleNav = (id) => {
    navigate(id, id === 'projects' ? { projectId: null } : {});
    onCloseMobile?.();
  };

  const mainItems = NAV_ITEMS.filter((i) => i.group === 'main');
  const supportItems = NAV_ITEMS.filter((i) => i.group === 'support');

  return (
    <>
      <div className={`sidebar-backdrop ${mobileOpen ? 'open' : ''}`} onClick={onCloseMobile} />
      <aside className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-mark-wrap" style={{ cursor: 'pointer' }} onClick={() => handleNav('dashboard')}>
            <StructuraLogo size={34} />
            <div className="brand-text">
              <span className="brand-name">STRUCTURA</span>
              <span className="brand-slogan">Build smarter. Estimate better.</span>
            </div>
          </div>

          <button
            type="button"
            className="sidebar-collapse-btn"
            onClick={onToggleCollapse}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
          </button>

          {mobileOpen && (
            <button
              type="button"
              className="btn btn-ghost btn-icon"
              onClick={onCloseMobile}
              style={{ color: '#CBD5E1' }}
              aria-label="Close navigation"
            >
              <X size={18} />
            </button>
          )}
        </div>

        <nav className="sidebar-nav" aria-label="Primary navigation">
          <div className="nav-section-label">Workspace</div>
          {mainItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            const badgeText = item.id === 'projects' && projects.length ? String(projects.length) : item.badge;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${isActive ? 'active' : ''}`}
                onClick={() => handleNav(item.id)}
                title={collapsed ? item.label : undefined}
              >
                <Icon size={18} />
                <span className="nav-label">{item.label}</span>
                {badgeText && <span className="nav-badge">{badgeText}</span>}
              </button>
            );
          })}

          <div className="nav-section-label" style={{ marginTop: 10 }}>Account & Help</div>
          {supportItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${isActive ? 'active' : ''}`}
                onClick={() => handleNav(item.id)}
                title={collapsed ? item.label : undefined}
              >
                <Icon size={18} />
                <span className="nav-label">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-profile">
            <div className="avatar" title={user?.fullName}>
              {getInitials(user?.fullName)}
            </div>
            <div className="sidebar-profile-info" style={{ cursor: 'pointer' }} onClick={() => handleNav('settings')}>
              <div className="sidebar-profile-name">{user?.fullName || 'Guest Engineer'}</div>
              <div className="sidebar-profile-role">{user?.role || 'Quantity Surveyor'}</div>
            </div>
            <button
              type="button"
              className="sidebar-logout-btn"
              onClick={signOut}
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
