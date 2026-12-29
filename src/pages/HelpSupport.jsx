import React, { useState } from 'react';
import { ChevronDown, ChevronUp, BookOpen, Mail, Phone, MapPin, Send, CheckCircle2 } from 'lucide-react';
import { FAQ_ITEMS, ESTIMATION_GUIDES } from '../data/referenceData';
import { useApp } from '../context/AppContext';
import { Disclaimer } from '../components/common/Disclaimer';

export function HelpSupport() {
  const { user, submitFeedback } = useApp();
  const [openFaq, setOpenFaq] = useState(0);
  const [form, setForm] = useState({
    name: user?.fullName || '',
    email: user?.email || '',
    category: 'General Question',
    subject: '',
    message: '',
  });
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim() || !form.email.trim() || !form.subject.trim() || !form.message.trim()) {
      setError('Please complete all required fields before submitting.');
      return;
    }
    submitFeedback(form);
    setSent(true);
    setForm((p) => ({ ...p, subject: '', message: '' }));
  };

  return (
    <div className="stack-lg">
      {/* FAQ */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Frequently Asked Questions</h3>
            <p className="card-subtitle">Common questions about calculations, prices, reports, and data privacy</p>
          </div>
        </div>
        <div className="card-body stack-sm">
          {FAQ_ITEMS.map((item, idx) => {
            const open = openFaq === idx;
            return (
              <div key={idx} className="accordion-item">
                <button type="button" className="accordion-trigger" onClick={() => setOpenFaq(open ? -1 : idx)}>
                  <span>{item.q}</span>
                  {open ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
                </button>
                {open && <div className="accordion-body">{item.a}</div>}
              </div>
            );
          })}
        </div>
      </div>

      {/* Estimation Guides */}
      <div>
        <h3 style={{ fontSize: 16, marginBottom: 12 }} className="row"><BookOpen size={18} className="text-green" /> Construction Estimation Guides</h3>
        <div className="grid-2">
          {ESTIMATION_GUIDES.map((g, i) => (
            <div key={i} className="card">
              <div className="card-header">
                <div>
                  <h4 className="card-title">{g.title}</h4>
                  <p className="card-subtitle">{g.summary}</p>
                </div>
              </div>
              <div className="card-body">
                <ul style={{ margin: 0, paddingLeft: 18, color: 'var(--text-secondary)', fontSize: 13.5, lineHeight: 1.7 }}>
                  {g.points.map((pt, j) => <li key={j}>{pt}</li>)}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Contact + Feedback */}
      <div className="grid-asymmetric">
        <form className="card" onSubmit={handleSubmit}>
          <div className="card-header">
            <div>
              <h3 className="card-title">Send Feedback or Support Request</h3>
              <p className="card-subtitle">Report bugs, suggest calculators, or request enterprise features</p>
            </div>
          </div>
          <div className="card-body stack-md">
            {sent && (
              <div className="info-box" style={{ background: 'var(--green-soft)', borderColor: 'var(--green-border)' }}>
                <CheckCircle2 size={17} />
                <span>Your message has been logged. Thank you for helping improve STRUCTURA!</span>
              </div>
            )}
            {error && <div className="form-error">{error}</div>}
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Your Name *</label>
                <input className="input" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Email Address *</label>
                <input type="email" className="input" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Category</label>
                <select className="select" value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}>
                  <option>General Question</option>
                  <option>Calculator Formula Feedback</option>
                  <option>Bug Report</option>
                  <option>Feature Request</option>
                  <option>Supplier Data Partnership</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Subject *</label>
                <input className="input" placeholder="Short summary" value={form.subject} onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))} />
              </div>
              <div className="form-group full">
                <label className="form-label">Message *</label>
                <textarea className="textarea" placeholder="Describe your question or suggestion..." value={form.message} onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))} />
              </div>
            </div>
            <div>
              <button type="submit" className="btn btn-primary"><Send size={15} /> Submit Feedback</button>
            </div>
          </div>
        </form>

        <div className="card">
          <div className="card-header"><h3 className="card-title">Support Information</h3></div>
          <div className="card-body stack-md text-sm">
            <div className="row" style={{ gap: 12 }}>
              <div className="stat-icon green"><Mail size={18} /></div>
              <div>
                <div className="font-semibold">Email Support</div>
                <div className="text-muted">support@structura-app.ng</div>
              </div>
            </div>
            <div className="row" style={{ gap: 12 }}>
              <div className="stat-icon navy"><Phone size={18} /></div>
              <div>
                <div className="font-semibold">Consultation Desk</div>
                <div className="text-muted">Mon – Fri, 8:00 AM – 5:00 PM WAT</div>
              </div>
            </div>
            <div className="row" style={{ gap: 12 }}>
              <div className="stat-icon blue"><MapPin size={18} /></div>
              <div>
                <div className="font-semibold">Primary Market Focus</div>
                <div className="text-muted">Nigeria (Lagos, Abuja, PH & Nationwide)</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Disclaimer />
    </div>
  );
}
