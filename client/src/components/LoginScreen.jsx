import { useState } from 'react';
import { Moon, Shield, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext.jsx';

const DEMO_ACCOUNTS = [
  { role: 'Ops', email: 'ops@sentinel.dev', team: 'Triage intake' },
  { role: 'Tech', email: 'tech@sentinel.dev', team: 'Engineering fix' },
  { role: 'Lead', email: 'lead@sentinel.dev', team: 'Escalation & SLA' }
];

export function LoginScreen({ onLogin, onRegister, dbNotice }) {
  const { theme, toggleTheme } = useTheme();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('ops@sentinel.dev');
  const [password, setPassword] = useState('sentinel123');
  const [role, setRole] = useState('ops');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') {
        await onLogin(email, password);
      } else {
        await onRegister({ name, email, password, role });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleQuickSignIn(demoEmail) {
    setError('');
    setBusy(true);
    try {
      await onLogin(demoEmail, 'sentinel123');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-shell">
      <div style={{ position: 'fixed', top: 18, right: 18, zIndex: 5 }}>
        <button
          type="button"
          className="btn btn-surface"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
        >
          {theme === 'dark' ? <Sun size={16} strokeWidth={1.6} /> : <Moon size={16} strokeWidth={1.6} />}
          <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
        </button>
      </div>

      <section className="login-card" aria-label="Sign in to Sentinel">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div className="brand-mark" aria-hidden="true">
            <Shield size={18} strokeWidth={1.75} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>Sentinel</h1>
            <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
              Issue triage and operational analytics
            </p>
          </div>
        </div>

        {dbNotice && (
          <div
            className="breakdown-row"
            style={{ fontSize: 12, color: 'var(--high)', background: 'var(--high-soft)' }}
          >
            {dbNotice}
          </div>
        )}

        {error && <div className="error-banner">{error}</div>}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {mode === 'register' && (
            <div className="field">
              <label htmlFor="auth-name" className="field-label">
                Full name
              </label>
              <input
                id="auth-name"
                type="text"
                className="input-box"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
          )}

          <div className="field">
            <label htmlFor="auth-email" className="field-label">
              Work email
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              className="input-box"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="auth-password" className="field-label">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              className="input-box"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {mode === 'register' && (
            <div className="field">
              <label htmlFor="auth-role" className="field-label">
                Team role
              </label>
              <select
                id="auth-role"
                className="input-box"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                <option value="ops">Operations Analyst</option>
                <option value="tech">Engineering</option>
              </select>
            </div>
          )}

          <button type="submit" className="btn btn-primary" disabled={busy} style={{ height: 40, marginTop: 4 }}>
            {busy ? 'Signing in...' : mode === 'login' ? 'Sign in' : 'Create account'}
          </button>
        </form>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            Quick role access
          </div>
          <div className="demo-grid">
            {DEMO_ACCOUNTS.map((acct) => (
              <button
                key={acct.role}
                type="button"
                className="demo-btn"
                disabled={busy}
                onClick={() => handleQuickSignIn(acct.email)}
              >
                <span style={{ fontWeight: 600, fontSize: 13 }}>{acct.role}</span>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{acct.team}</span>
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          className="btn btn-subtle"
          onClick={() => {
            setError('');
            setMode((m) => (m === 'login' ? 'register' : 'login'));
          }}
        >
          {mode === 'login' ? 'Need an account? Register' : 'Already have an account? Sign in'}
        </button>
      </section>
    </main>
  );
}
