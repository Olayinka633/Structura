import React, { useState } from 'react';
import {
  User,
  SlidersHorizontal,
  Bell,
  Lock,
  Database,
  Sun,
  Moon,
  Save,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CURRENCIES, getInitials } from '../lib/formatters';

export function Settings() {
  const {
    user,
    settings,
    isSupabaseConfigured,
    updateProfile,
    updateSettings,
    resetPassword,
    showToast,
  } = useApp();

  const [tab, setTab] = useState('profile');
  const [profile, setProfile] = useState({
    fullName: user?.fullName || '',
    email: user?.email || '',
    role: user?.role || '',
    company: user?.company || '',
    phone: user?.phone || '',
    location: user?.location || 'Lagos, Nigeria',
  });

  const handleSaveProfile = (e) => {
    e.preventDefault();
    if (!profile.fullName.trim()) {
      showToast('Full name cannot be empty.', 'error');
      return;
    }
    updateProfile(profile);
  };

  const handleResetPass = async () => {
    const res = await resetPassword(user?.email || '');
    if (res.error) showToast(res.error, 'error');
    else showToast(res.message, 'info');
  };

  return (
    <div className="stack-lg">
      <div className="tabs">
        <button type="button" className={`tab-btn ${tab === 'profile' ? 'active' : ''}`} onClick={() => setTab('profile')}><User size={15} /> Profile</button>
        <button type="button" className={`tab-btn ${tab === 'preferences' ? 'active' : ''}`} onClick={() => setTab('preferences')}><SlidersHorizontal size={15} /> Preferences</button>
        <button type="button" className={`tab-btn ${tab === 'notifications' ? 'active' : ''}`} onClick={() => setTab('notifications')}><Bell size={15} /> Notifications</button>
        <button type="button" className={`tab-btn ${tab === 'security' ? 'active' : ''}`} onClick={() => setTab('security')}><Lock size={15} /> Security & Backend</button>
      </div>

      {tab === 'profile' && (
        <form className="card" onSubmit={handleSaveProfile}>
          <div className="card-header">
            <div className="row" style={{ gap: 14 }}>
              <div className="avatar lg navy">{getInitials(profile.fullName)}</div>
              <div>
                <h3 className="card-title">{profile.fullName || 'Your Profile'}</h3>
                <p className="card-subtitle">{profile.role || 'Construction Professional'}</p>
              </div>
            </div>
          </div>
          <div className="card-body">
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input className="input" value={profile.fullName} onChange={(e) => setProfile((p) => ({ ...p, fullName: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input type="email" className="input" value={profile.email} onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Professional Role</label>
                <input className="input" value={profile.role} onChange={(e) => setProfile((p) => ({ ...p, role: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Company / Practice</label>
                <input className="input" value={profile.company} onChange={(e) => setProfile((p) => ({ ...p, company: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input className="input" value={profile.phone} onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Location</label>
                <input className="input" value={profile.location} onChange={(e) => setProfile((p) => ({ ...p, location: e.target.value }))} />
              </div>
            </div>
          </div>
          <div className="card-footer" style={{ justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary"><Save size={15} /> Save Profile</button>
          </div>
        </form>
      )}

      {tab === 'preferences' && (
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Regional & Display Preferences</h3>
              <p className="card-subtitle">Nigerian Naira (₦) is the default base currency</p>
            </div>
          </div>
          <div className="card-body stack-md">
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Preferred Display Currency</label>
                <select className="select" value={settings.currency} onChange={(e) => updateSettings({ currency: e.target.value })}>
                  {Object.values(CURRENCIES).map((c) => (
                    <option key={c.code} value={c.code}>{c.name}</option>
                  ))}
                </select>
                <span className="form-hint">Non-NGN display uses indicative planning conversion rates.</span>
              </div>
              <div className="form-group">
                <label className="form-label">Preferred Measurement Units</label>
                <select className="select" value={settings.unitSystem} onChange={(e) => updateSettings({ unitSystem: e.target.value })}>
                  <option value="metric">Metric — SI (m, m², m³, mm, kg)</option>
                  <option value="imperial">Imperial reference note (ft, in)</option>
                </select>
              </div>
            </div>

            <div className="toggle-row">
              <div>
                <div className="font-semibold">Interface Theme</div>
                <div className="text-xs text-muted">Choose between light commercial SaaS mode and dark mode.</div>
              </div>
              <div className="row">
                <button
                  type="button"
                  className={`btn btn-sm ${settings.theme === 'light' ? 'btn-navy' : 'btn-secondary'}`}
                  onClick={() => updateSettings({ theme: 'light' })}
                >
                  <Sun size={15} /> Light
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${settings.theme === 'dark' ? 'btn-navy' : 'btn-secondary'}`}
                  onClick={() => updateSettings({ theme: 'dark' })}
                >
                  <Moon size={15} /> Dark
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'notifications' && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Notification Preferences</h3>
          </div>
          <div className="card-body">
            {[
              { key: 'projectUpdates', title: 'Project Updates', desc: 'Status changes, progress milestones, and expense entries.' },
              { key: 'savedEstimates', title: 'Saved Estimates', desc: 'Alerts when cost estimates are saved or updated.' },
              { key: 'priceChanges', title: 'Material Price Changes', desc: 'Updates when tracked material prices are modified.' },
              { key: 'reportGeneration', title: 'Report Generation', desc: 'Confirmations when PDF reports are exported.' },
              { key: 'accountActivity', title: 'Account Activity', desc: 'Sign-in, profile, and security events.' },
            ].map((item) => {
              const on = Boolean(settings.notifications?.[item.key]);
              return (
                <div key={item.key} className="toggle-row">
                  <div>
                    <div className="font-semibold">{item.title}</div>
                    <div className="text-xs text-muted">{item.desc}</div>
                  </div>
                  <button
                    type="button"
                    className={`switch ${on ? 'on' : ''}`}
                    aria-label={item.title}
                    onClick={() => updateSettings({ notifications: { [item.key]: !on } })}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'security' && (
        <div className="stack-md">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title"><Lock size={16} /> Password & Account Security</h3>
            </div>
            <div className="card-body stack-md">
              <p className="text-sm text-secondary">
                STRUCTURA never stores user passwords directly inside application tables or browser local storage. Authentication is managed securely through Supabase Auth when connected.
              </p>
              <div>
                <button type="button" className="btn btn-secondary" onClick={handleResetPass}>
                  Send Password Reset Email
                </button>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title"><Database size={16} /> Supabase Backend Connection</h3>
              <span className={`badge ${isSupabaseConfigured ? 'badge-green' : 'badge-amber'}`}>
                {isSupabaseConfigured ? 'Connected' : 'Local Persistence Mode'}
              </span>
            </div>
            <div className="card-body stack-sm text-sm">
              <div className="info-box">
                <CheckCircle2 size={17} />
                <div>
                  {isSupabaseConfigured ? (
                    <span>Your app is actively connected to Supabase Cloud Auth and PostgreSQL.</span>
                  ) : (
                    <span>
                      To enable cloud authentication and multi-device sync, run <code>supabase/schema.sql</code> in your Supabase project, copy <code>.env.example</code> to <code>.env</code>, and set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>.
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
