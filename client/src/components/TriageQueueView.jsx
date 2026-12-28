import { Search } from 'lucide-react';
import {
  CATEGORY_OPTIONS,
  PRIORITY_OPTIONS,
  STATUS_OPTIONS,
  formatRelativeTime,
  formatSlaRemaining,
  getCategoryLabel,
  getPriorityLabel,
  getSeverityLabel,
  getStatusLabel
} from '../utils/formatters.js';

export function TriageQueueView({
  tickets,
  counts,
  filters,
  loading,
  onFilterChange,
  onSelectTicket
}) {
  const statusChips = [
    { value: 'all', label: 'All', count: counts?.all ?? tickets.length },
    ...STATUS_OPTIONS.map((s) => ({
      value: s.value,
      label: s.label,
      count: counts?.[s.value] ?? 0
    }))
  ];

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="control-surface">
        <div className="filter-row">
          <div className="search-wrap">
            <Search size={16} strokeWidth={1.6} className="search-icon" aria-hidden="true" />
            <input
              type="search"
              className="input-box search-input"
              aria-label="Search tickets"
              placeholder="Search tickets"
              value={filters.search}
              onChange={(e) => onFilterChange({ search: e.target.value })}
            />
          </div>

          <select
            className="input-box"
            aria-label="Filter by priority"
            value={filters.priority}
            onChange={(e) => onFilterChange({ priority: e.target.value })}
          >
            <option value="all">All priorities</option>
            {PRIORITY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            className="input-box"
            aria-label="Filter by category"
            value={filters.category}
            onChange={(e) => onFilterChange({ category: e.target.value })}
          >
            <option value="all">All categories</option>
            {CATEGORY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            className="input-box"
            aria-label="Filter by SLA health"
            value={filters.sla}
            onChange={(e) => onFilterChange({ sla: e.target.value })}
          >
            <option value="all">All SLA states</option>
            <option value="breached">Breached SLA</option>
            <option value="at_risk">At risk (under 4h)</option>
            <option value="healthy">On track</option>
          </select>

          <select
            className="input-box"
            aria-label="Sort tickets"
            value={filters.sort}
            onChange={(e) => onFilterChange({ sort: e.target.value })}
          >
            <option value="score_desc">Highest score</option>
            <option value="sla_asc">Earliest SLA deadline</option>
            <option value="newest">Newest created</option>
            <option value="oldest">Oldest created</option>
            <option value="score_asc">Lowest score</option>
          </select>
        </div>

        <div className="chip-strip" role="group" aria-label="Status filter">
          {statusChips.map((chip) => (
            <button
              key={chip.value}
              type="button"
              className={`chip${filters.status === chip.value ? ' active' : ''}`}
              aria-pressed={filters.status === chip.value}
              onClick={() => onFilterChange({ status: chip.value })}
            >
              <span>{chip.label}</span>
              <span className="mono" style={{ fontSize: 11, opacity: 0.8 }}>
                {chip.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="card-box" style={{ color: 'var(--text-secondary)' }}>
          Loading triage queue...
        </div>
      ) : tickets.length === 0 ? (
        <div className="card-box" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ fontWeight: 500 }}>No matching issues</div>
          <div style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
            Clear one or more active filters to view all tracked tickets.
          </div>
        </div>
      ) : (
        <div className="ticket-list">
          {tickets.map((ticket) => {
            const sla = formatSlaRemaining(ticket.slaDueAt, ticket.status);
            const slaTone =
              sla.state === 'breached'
                ? 'var(--critical)'
                : sla.state === 'at_risk'
                ? 'var(--high)'
                : sla.state === 'met'
                ? 'var(--low)'
                : 'var(--text-secondary)';

            return (
              <div className="ticket-row-wrap card-hover-wrap" key={ticket._id}>
                <button
                  type="button"
                  className="ticket-row card-hover-inner"
                  onClick={() => onSelectTicket(ticket)}
                >
                  <span className="mono" style={{ fontSize: 13, fontWeight: 500, color: 'var(--accent-text)' }}>
                    {ticket.ticketKey}
                  </span>

                  <div className="ticket-title-block">
                    <span className="ticket-title">{ticket.title}</span>
                    <span className="ticket-sub">
                      <span>{getCategoryLabel(ticket.category)}</span>
                      <span>{getSeverityLabel(ticket.severity)}</span>
                      <span>{ticket.assignee || 'Unassigned'}</span>
                      <span>{formatRelativeTime(ticket.createdAt)}</span>
                    </span>
                  </div>

                  <span className={`pill tier-${ticket.priorityTier}`}>
                    <span className="dot" style={{ backgroundColor: 'currentColor' }} />
                    <span>{getPriorityLabel(ticket.priorityTier)}</span>
                  </span>

                  <span className="pill status-pill">{getStatusLabel(ticket.status)}</span>

                  <span className="mono" style={{ fontSize: 12, color: slaTone }}>
                    {sla.label}
                  </span>

                  <span className="score-badge mono">{ticket.priorityScore}</span>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
