import { useCallback, useEffect, useState } from 'react';
import { api } from './api/client.js';
import { useAuth } from './context/AuthContext.jsx';
import { AmbientBackdrop } from './components/AmbientBackdrop.jsx';
import { Sidebar } from './components/Sidebar.jsx';
import { Topbar } from './components/Topbar.jsx';
import { KpiStrip } from './components/KpiStrip.jsx';
import { TriageQueueView } from './components/TriageQueueView.jsx';
import { TicketDrawer } from './components/TicketDrawer.jsx';
import { NewTicketModal } from './components/NewTicketModal.jsx';
import { AnalyticsView } from './components/AnalyticsView.jsx';
import { ReportsView } from './components/ReportsView.jsx';
import { RulesView } from './components/RulesView.jsx';
import { LoginScreen } from './components/LoginScreen.jsx';

const INITIAL_FILTERS = {
  search: '',
  status: 'all',
  priority: 'all',
  category: 'all',
  sla: 'all',
  sort: 'score_desc'
};

export default function App() {
  const { user, loading: authLoading, login, register, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('triage');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [tickets, setTickets] = useState([]);
  const [counts, setCounts] = useState(null);
  const [ticketsLoading, setTicketsLoading] = useState(false);

  const [selectedTicket, setSelectedTicket] = useState(null);
  const [allowedTransitions, setAllowedTransitions] = useState([]);

  const [analytics, setAnalytics] = useState(null);
  const [analyticsDays, setAnalyticsDays] = useState(14);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  const [rules, setRules] = useState(null);
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState('');
  const [errorBanner, setErrorBanner] = useState('');
  const [dbNotice, setDbNotice] = useState('');

  useEffect(() => {
    let active = true;
    api
      .health()
      .then((res) => {
        if (active && res?.database === 'memory') {
          setDbNotice(
            'Using local session database because MongoDB Atlas blocked this IP. Add 0.0.0.0/0 in Atlas Network Access to sync with cloud.'
          );
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const showToast = useCallback((message) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) {
      return undefined;
    }
    const timer = window.setTimeout(() => setToast(''), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const fetchTickets = useCallback(async () => {
    if (!user) {
      return;
    }
    setTicketsLoading(true);
    setErrorBanner('');
    try {
      const res = await api.listTickets(filters);
      setTickets(res.tickets || []);
      setCounts(res.counts || null);
    } catch (err) {
      setErrorBanner(err.message);
    } finally {
      setTicketsLoading(false);
    }
  }, [user, filters]);

  const fetchAnalytics = useCallback(async () => {
    if (!user) {
      return;
    }
    setAnalyticsLoading(true);
    try {
      const res = await api.getAnalytics(analyticsDays);
      setAnalytics(res);
    } catch (err) {
      setErrorBanner(err.message);
    } finally {
      setAnalyticsLoading(false);
    }
  }, [user, analyticsDays]);

  const fetchRules = useCallback(async () => {
    if (!user) {
      return;
    }
    try {
      const res = await api.getRules();
      setRules(res.rules);
    } catch {
    }
  }, [user]);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  useEffect(() => {
    fetchRules();
  }, [fetchRules]);

  const refreshAll = useCallback(async () => {
    await Promise.all([fetchTickets(), fetchAnalytics(), fetchRules()]);
  }, [fetchTickets, fetchAnalytics, fetchRules]);

  async function handleSelectTicket(ticket) {
    try {
      const res = await api.getTicket(ticket._id);
      setSelectedTicket(res.ticket);
      setAllowedTransitions(res.allowedTransitions || []);
    } catch (err) {
      setErrorBanner(err.message);
    }
  }

  async function handleCreateTicket(payload) {
    const res = await api.createTicket(payload);
    showToast(`Created ${res.ticket.ticketKey} (score ${res.ticket.priorityScore})`);
    await refreshAll();
  }

  async function handleTransition(id, payload) {
    try {
      const res = await api.transitionTicket(id, payload);
      setSelectedTicket(res.ticket);
      setAllowedTransitions(res.allowedTransitions || []);
      showToast(`Updated ${res.ticket.ticketKey} to ${res.ticket.status.replace('_', ' ')}`);
      await refreshAll();
    } catch (err) {
      setErrorBanner(err.message);
    }
  }

  async function handleUpdateTicket(id, payload) {
    try {
      const res = await api.updateTicket(id, payload);
      setSelectedTicket(res.ticket);
      setAllowedTransitions(res.allowedTransitions || []);
      showToast(`Saved changes on ${res.ticket.ticketKey}`);
      await refreshAll();
    } catch (err) {
      setErrorBanner(err.message);
    }
  }

  async function handleDeleteTicket(id) {
    try {
      await api.deleteTicket(id);
      setSelectedTicket(null);
      showToast('Ticket removed');
      await refreshAll();
    } catch (err) {
      setErrorBanner(err.message);
    }
  }

  async function handleSaveRules(nextRules) {
    try {
      const res = await api.updateRules(nextRules);
      setRules(res.rules);
      showToast(`Rules saved; rescored ${res.rescoredCount} open tickets`);
      await refreshAll();
    } catch (err) {
      setErrorBanner(err.message);
    }
  }

  async function handleExport(format) {
    setExporting(true);
    try {
      await api.downloadReport(format, filters);
      showToast(`Downloaded ${format.toUpperCase()} report`);
    } catch (err) {
      setErrorBanner(err.message);
    } finally {
      setExporting(false);
    }
  }

  async function handleSwitchDemo(email) {
    try {
      const nextUser = await login(email, 'sentinel123');
      if (selectedTicket) {
        const res = await api.getTicket(selectedTicket._id);
        setSelectedTicket(res.ticket);
        setAllowedTransitions(res.allowedTransitions || []);
      }
      showToast(`Switched to ${nextUser.name} (${nextUser.role})`);
    } catch (err) {
      setErrorBanner(err.message);
    }
  }

  function updateFilters(patch) {
    setFilters((prev) => ({ ...prev, ...patch }));
  }

  if (authLoading) {
    return (
      <>
        <AmbientBackdrop />
        <div className="login-shell">
          <div className="card-box">Restoring session...</div>
        </div>
      </>
    );
  }

  if (!user) {
    return (
      <>
        <AmbientBackdrop />
        <LoginScreen onLogin={login} onRegister={register} dbNotice={dbNotice} />
      </>
    );
  }

  return (
    <>
      <AmbientBackdrop />
      <div className="app-shell">
        <Sidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          counts={counts}
          user={user}
          onSwitchDemo={handleSwitchDemo}
          onLogout={logout}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <div className="main-area">
          <Topbar
            activeTab={activeTab}
            onOpenMenu={() => setMobileMenuOpen(true)}
            onNewTicket={() => setNewModalOpen(true)}
            onRefresh={refreshAll}
            refreshing={ticketsLoading || analyticsLoading}
          />

          <main className="content-wrap">
            {dbNotice && (
              <div
                className="breakdown-row"
                style={{ fontSize: 13, color: 'var(--high)', background: 'var(--high-soft)' }}
              >
                {dbNotice}
              </div>
            )}
            {errorBanner && <div className="error-banner">{errorBanner}</div>}

            <KpiStrip overview={analytics?.overview} counts={counts} />

            {activeTab === 'triage' && (
              <TriageQueueView
                tickets={tickets}
                counts={counts}
                filters={filters}
                loading={ticketsLoading}
                onFilterChange={updateFilters}
                onSelectTicket={handleSelectTicket}
              />
            )}

            {activeTab === 'analytics' && (
              <AnalyticsView
                analytics={analytics}
                days={analyticsDays}
                onDaysChange={setAnalyticsDays}
                loading={analyticsLoading}
              />
            )}

            {activeTab === 'reports' && (
              <ReportsView
                tickets={tickets}
                filters={filters}
                onFilterChange={updateFilters}
                onExport={handleExport}
                exporting={exporting}
              />
            )}

            {activeTab === 'rules' && (
              <RulesView
                rules={rules}
                userRole={user.role}
                onSave={handleSaveRules}
              />
            )}
          </main>
        </div>
      </div>

      <TicketDrawer
        ticket={selectedTicket}
        allowedTransitions={allowedTransitions}
        userRole={user.role}
        onClose={() => setSelectedTicket(null)}
        onTransition={handleTransition}
        onUpdate={handleUpdateTicket}
        onDelete={handleDeleteTicket}
      />

      <NewTicketModal
        open={newModalOpen}
        rules={rules}
        onClose={() => setNewModalOpen(false)}
        onCreate={handleCreateTicket}
      />

      {toast && (
        <div className="toast-banner" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </>
  );
}
