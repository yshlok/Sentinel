import { Menu, Moon, Plus, RefreshCw, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext.jsx';

const TAB_META = {
  triage: {
    title: 'Triage queue',
    subtitle: 'Rule-scored incoming issues and role-gated team handoffs'
  },
  analytics: {
    title: 'Operational analytics',
    subtitle: 'Resolution pace, workflow stage bottlenecks, and category trends'
  },
  reports: {
    title: 'Exportable reports',
    subtitle: 'Filter active or historical records and download CSV or JSON snapshots'
  },
  rules: {
    title: 'Scoring rules',
    subtitle: 'Priority scoring weights and SLA target windows per severity'
  }
};

export function Topbar({ activeTab, onOpenMenu, onNewTicket, onRefresh, refreshing }) {
  const { theme, toggleTheme } = useTheme();
  const meta = TAB_META[activeTab] || TAB_META.triage;

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="btn btn-surface btn-icon mobile-menu-btn"
          onClick={onOpenMenu}
          aria-label="Open navigation"
        >
          <Menu size={18} strokeWidth={1.6} />
        </button>
        <div style={{ minWidth: 0 }}>
          <h1 className="page-title">{meta.title}</h1>
          <p className="page-subtitle">{meta.subtitle}</p>
        </div>
      </div>

      <div className="topbar-actions">
        <button
          type="button"
          className="btn btn-surface btn-icon"
          onClick={onRefresh}
          aria-label="Refresh workspace data"
          title="Refresh data"
        >
          <RefreshCw
            size={16}
            strokeWidth={1.6}
            style={{
              transition: 'transform 300ms var(--ease-out)',
              transform: refreshing ? 'rotate(180deg)' : 'rotate(0deg)'
            }}
          />
        </button>

        <button
          type="button"
          className="btn btn-surface"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
        >
          {theme === 'dark' ? (
            <Sun size={16} strokeWidth={1.6} aria-hidden="true" />
          ) : (
            <Moon size={16} strokeWidth={1.6} aria-hidden="true" />
          )}
          <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
        </button>

        <button type="button" className="btn btn-primary" onClick={onNewTicket}>
          <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
          <span>New ticket</span>
        </button>
      </div>
    </header>
  );
}
