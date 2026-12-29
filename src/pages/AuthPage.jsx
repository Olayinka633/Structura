import React, { useState } from 'react';
import { Calculator, ClipboardList, FolderKanban, ShieldCheck, ArrowRight, CheckCircle2 } from 'lucide-react';
import { StructuraLogo } from '../components/common/Icons';
import { useApp } from '../context/AppContext';

export function AuthPage() {
  const { signIn, signUp, signInLocal, resetPassword, isSupabaseConfigured } = useApp();
  const [mode, setMode] = useState('login'); // login | signup | forgot
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'Civil Engineer / Quantity Surveyor',
    company: '',
  });

  const handleChange = (k, v) => {
    setForm((prev) => ({ ...prev, [k]: v }));
    setError('');
    setInfoMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMsg('');

    const emailTrim = form.email.trim();
    if (!emailTrim || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrim)) {
      setError('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'forgot') {
        const res = await resetPassword(emailTrim);
        if (res.error) setError(res.error);
        else setInfoMsg(res.message);
      } else if (mode === 'signup') {
        if (!form.fullName.trim()) {
          setError('Please enter your full name.');
          setLoading(false);
          return;
        }
        if (form.password.length < 6) {
          setError('Password must be at least 6 characters.');
          setLoading(false);
          return;
        }
        if (form.password !== form.confirmPassword) {
          setError('Passwords do not match.');
          setLoading(false);
          return;
        }
        const res = await signUp({
          fullName: form.fullName.trim(),
          email: emailTrim,
          password: form.password,
          role: form.role,
          company: form.company.trim(),
        });
        if (res.error) setError(res.error);
      } else {
        if (!form.password) {
          setError('Please enter your password.');
          setLoading(false);
          return;
        }
        const res = await signIn({ email: emailTrim, password: form.password });
        if (res.error) setError(res.error);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-hero">
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div className="row" style={{ gap: 12 }}>
            <StructuraLogo size={42} />
            <div>
              <div className="brand-name" style={{ fontSize: 22 }}>STRUCTURA</div>
              <div style={{ color: '#A7F3D0', fontSize: 13 }}>Build smarter. Estimate better.</div>
            </div>
          </div>

          <h1 style={{ color: '#FFFFFF', fontSize: 34, lineHeight: 1.18, marginTop: 42, maxWidth: 480 }}>
            Precision construction estimation & project management for Nigeria.
          </h1>
          <p style={{ color: '#CBD5E1', fontSize: 15, marginTop: 14, maxWidth: 480, lineHeight: 1.6 }}>
            Plan material quantities, prepare structured Bills of Quantities in Naira (₦), monitor supplier rates, and export client-ready PDF reports from one commercial workspace.
          </p>

          <div className="auth-feature-list">
            <div className="auth-feature">
              <Calculator size={20} style={{ color: '#6EE7B7', flexShrink: 0, marginTop: 2 }} />
              <div>
                <div className="font-semibold" style={{ color: '#FFFFFF' }}>9 Engineering Calculators</div>
                <div className="text-sm" style={{ color: '#CBD5E1' }}>Concrete, blocks, cement, sand/granite, rebar, plastering, flooring, paint & roofing.</div>
              </div>
            </div>
            <div className="auth-feature">
              <ClipboardList size={20} style={{ color: '#6EE7B7', flexShrink: 0, marginTop: 2 }} />
              <div>
                <div className="font-semibold" style={{ color: '#FFFFFF' }}>12-Stage Cost Estimator</div>
                <div className="text-sm" style={{ color: '#CBD5E1' }}>Auto-calculating BOQ items with wastage, labour, haulage, and contingency allowances.</div>
              </div>
            </div>
            <div className="auth-feature">
              <FolderKanban size={20} style={{ color: '#6EE7B7', flexShrink: 0, marginTop: 2 }} />
              <div>
                <div className="font-semibold" style={{ color: '#FFFFFF' }}>Projects, Budgets & Branded PDFs</div>
                <div className="text-sm" style={{ color: '#CBD5E1' }}>Track expenses, compare market prices, and generate professional A4 reports instantly.</div>
              </div>
            </div>
          </div>
        </div>

        <div className="row" style={{ color: '#94A3B8', fontSize: 12, position: 'relative', zIndex: 1 }}>
          <ShieldCheck size={16} style={{ color: '#6EE7B7' }} />
          <span>
            {isSupabaseConfigured
              ? 'Secured with Supabase Authentication & Row-Level Security.'
              : 'Supabase Auth ready — running in local browser persistence mode until keys are set.'}
          </span>
        </div>
      </div>

      <div className="auth-form-side">
        <div className="auth-card">
          <div className="mb-4">
            <h2 style={{ fontSize: 22 }}>
              {mode === 'login' ? 'Sign in to your account' : mode === 'signup' ? 'Create your Structura account' : 'Reset your password'}
            </h2>
            <p className="text-sm text-muted mt-1">
              {mode === 'login'
                ? 'Access your projects, estimates, and calculation history.'
                : mode === 'signup'
                ? 'Start planning Nigerian construction projects smarter.'
                : 'Enter your email address to receive a password reset link.'}
            </p>
          </div>

          {!isSupabaseConfigured && (
            <div className="info-box mb-3" style={{ fontSize: 12 }}>
              <CheckCircle2 size={16} />
              <div>
                <strong>Local Workspace Mode:</strong> Passwords are never stored locally. Enter any credentials or launch the demo workspace immediately. Connect Supabase via <code>.env</code> for cloud sync.
              </div>
            </div>
          )}

          {error && (
            <div className="disclaimer-box mb-3" style={{ background: 'var(--danger-soft)', borderColor: 'var(--danger-border)', color: 'var(--danger)' }}>
              {error}
            </div>
          )}
          {infoMsg && (
            <div className="info-box mb-3" style={{ background: 'var(--green-soft)', borderColor: 'var(--green-border)' }}>
              {infoMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="stack-md">
            {mode === 'signup' && (
              <>
                <div className="form-group">
                  <label className="form-label">Full Name *</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="e.g., Engr. Chinedu Okafor"
                    value={form.fullName}
                    onChange={(e) => handleChange('fullName', e.target.value)}
                  />
                </div>
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Role</label>
                    <select className="select" value={form.role} onChange={(e) => handleChange('role', e.target.value)}>
                      <option>Civil Engineer / Quantity Surveyor</option>
                      <option>Contractor / Builder</option>
                      <option>Property Developer</option>
                      <option>Architect</option>
                      <option>Student / Researcher</option>
                      <option>Homeowner</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Company (optional)</label>
                    <input
                      type="text"
                      className="input"
                      placeholder="Firm name"
                      value={form.company}
                      onChange={(e) => handleChange('company', e.target.value)}
                    />
                  </div>
                </div>
              </>
            )}

            <div className="form-group">
              <label className="form-label">Email Address *</label>
              <input
                type="email"
                className="input"
                placeholder="name@company.com"
                value={form.email}
                onChange={(e) => handleChange('email', e.target.value)}
                autoComplete="email"
              />
            </div>

            {mode !== 'forgot' && (
              <div className="form-group">
                <div className="form-label">
                  <span>Password *</span>
                  {mode === 'login' && (
                    <button
                      type="button"
                      className="btn-ghost"
                      style={{ border: 'none', padding: 0, fontSize: 12, color: 'var(--green)', cursor: 'pointer', fontWeight: 600 }}
                      onClick={() => { setMode('forgot'); setError(''); setInfoMsg(''); }}
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <input
                  type="password"
                  className="input"
                  placeholder="••••••••"
                  value={form.password}
                  onChange={(e) => handleChange('password', e.target.value)}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                />
              </div>
            )}

            {mode === 'signup' && (
              <div className="form-group">
                <label className="form-label">Confirm Password *</label>
                <input
                  type="password"
                  className="input"
                  placeholder="Re-enter password"
                  value={form.confirmPassword}
                  onChange={(e) => handleChange('confirmPassword', e.target.value)}
                />
              </div>
            )}

            <button type="submit" className="btn btn-primary btn-lg w-full" disabled={loading}>
              {loading ? <span className="spinner" /> : null}
              {mode === 'login' ? 'Sign In' : mode === 'signup' ? 'Create Account' : 'Send Reset Link'}
              {!loading && <ArrowRight size={17} />}
            </button>
          </form>

          {mode === 'login' && (
            <button
              type="button"
              className="btn btn-secondary w-full mt-3"
              onClick={() => signInLocal()}
            >
              Continue to Instant Demo Workspace
            </button>
          )}

          <div className="mt-4" style={{ textAlign: 'center', fontSize: 13 }}>
            {mode === 'login' ? (
              <>
                <span className="text-muted">Don’t have an account? </span>
                <button
                  type="button"
                  style={{ background: 'none', border: 'none', color: 'var(--green)', fontWeight: 600, cursor: 'pointer' }}
                  onClick={() => { setMode('signup'); setError(''); setInfoMsg(''); }}
                >
                  Create account
                </button>
              </>
            ) : (
              <button
                type="button"
                style={{ background: 'none', border: 'none', color: 'var(--green)', fontWeight: 600, cursor: 'pointer' }}
                onClick={() => { setMode('login'); setError(''); setInfoMsg(''); }}
              >
                ← Back to sign in
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
