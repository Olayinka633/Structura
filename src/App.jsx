import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Sidebar } from './components/layout/Sidebar';
import { Topbar } from './components/layout/Topbar';
import { ToastContainer } from './components/common/ToastContainer';
import { AuthPage } from './pages/AuthPage';
import { Dashboard } from './pages/Dashboard';
import { Calculators } from './pages/Calculators';
import { CostEstimator } from './pages/CostEstimator';
import { MaterialPrices } from './pages/MaterialPrices';
import { Projects, ProjectFormModal } from './pages/Projects';
import { Reports } from './pages/Reports';
import { Settings } from './pages/Settings';
import { HelpSupport } from './pages/HelpSupport';

function AppContent() {
  const { user, activePage, authLoading, newProjectModalOpen, setNewProjectModalOpen } = useApp();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (authLoading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-page)' }}>
        <div className="stack-sm" style={{ alignItems: 'center' }}>
          <div className="spinner" style={{ width: 28, height: 28, borderColor: 'rgba(16,43,70,0.2)', borderTopColor: '#15966B' }} />
          <span className="text-sm text-muted">Loading STRUCTURA...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <AuthPage />
        <ToastContainer />
      </>
    );
  }

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard': return <Dashboard />;
      case 'calculators': return <Calculators />;
      case 'estimator': return <CostEstimator />;
      case 'prices': return <MaterialPrices />;
      case 'projects': return <Projects />;
      case 'reports': return <Reports />;
      case 'settings': return <Settings />;
      case 'help': return <HelpSupport />;
      default: return <Dashboard />;
    }
  };

  return (
    <div className="app-shell">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className={`main-wrap ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
        <Topbar onOpenMobile={() => setMobileMenuOpen(true)} />
        <main className="page-content">
          {renderPage()}
        </main>
      </div>

      <ProjectFormModal
        open={newProjectModalOpen}
        onClose={() => setNewProjectModalOpen(false)}
      />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
