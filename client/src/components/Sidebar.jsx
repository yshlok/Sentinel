import { BarChart3, FileSpreadsheet, Inbox, LogOut, Shield, SlidersHorizontal, X } from 'lucide-react';

const NAV_ITEMS = [
  { id: 'triage', label: 'Triage Queue', icon: Inbox },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'reports', label: 'Reports', icon: FileSpreadsheet },
  { id: 'rules', label: 'Scoring Rules', icon: SlidersHorizontal }
];

const DEMO_SWITCH = [
  { role: 'ops', email: 'ops@sentinel.dev', label: 'Ops' },
  { role: 'tech', email: 'tech@sentinel.dev', label: 'Tech' },
  { role: 'lead', email: 'lead@sentinel.dev', label: 'Lead' }
];

export function Sidebar({
  activeTab,
  onSelectTab,
  counts,
  user,
  onSwitchDemo,
  onLogout,
  mobileOpen,
  onCloseMobile
}) {
  const openTotal = counts ? counts.all - counts.resolved - counts.closed : 0;

  return (
    <>
      <div
        className={`sidebar-backdrop${mobileOpen ? ' open' : ''}`}
        onClick={onCloseMobile}
        aria-hidden="true"
      />
      <aside className={`sidebar${mobileOpen ? ' open' : ''}`} aria-label="Workspace navigation">
        <div>
          <div className="brand-row">
            <div className="brand-mark" aria-hidden="true">
              <Shield size={17} strokeWidth={1.75} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="brand-title">Sentinel</div>
              <div className="brand-sub">Issue triage</div>
            </div>
            {mobileOpen && (
              <button
                type="button"
                className="btn btn-subtle btn-icon mobile-menu-btn"
                onClick={onCloseMobile}
                aria-label="Close navigation"
              >
                <X size={16} strokeWidth={1.6} />
              </button>
            )}
          </div>

          <nav className="nav-group">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-item${active ? ' active' : ''}`}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => {
                    onSelectTab(item.id);
                    onCloseMobile();
                  }}
                >
                  <span className="nav-item-left">
                    <Icon size={17} strokeWidth={1.6} aria-hidden="true" />
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'triage' && (
                    <span className="nav-count mono">{openTotal}</span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="user-card">
            <div className="user-meta">
              <span className="user-name">{user?.name}</span>
              <span className="role-tag">{user?.role}</span>
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Quick role view
            </div>
            <div className="chip-strip">
              {DEMO_SWITCH.map((item) => (
                <button
                  key={item.role}
                  type="button"
                  className={`chip${user?.role === item.role ? ' active' : ''}`}
                  aria-pressed={user?.role === item.role}
                  onClick={() => onSwitchDemo(item.email)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="btn btn-subtle"
              style={{ width: '100%', marginTop: 4 }}
              onClick={onLogout}
            >
              <LogOut size={15} strokeWidth={1.6} aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
