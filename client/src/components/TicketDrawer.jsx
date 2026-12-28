import { useEffect, useState } from 'react';
import { ArrowRight, Trash2, X } from 'lucide-react';
import {
  formatShortDate,
  formatSlaRemaining,
  getCategoryLabel,
  getImpactLabel,
  getPriorityLabel,
  getSeverityLabel,
  getStatusLabel
} from '../utils/formatters.js';

export function TicketDrawer({
  ticket,
  allowedTransitions,
  userRole,
  onClose,
  onTransition,
  onUpdate,
  onDelete
}) {
  const [note, setNote] = useState('');
  const [assignee, setAssignee] = useState(ticket?.assignee || 'Unassigned');
  const [overrideScore, setOverrideScore] = useState(String(ticket?.priorityScore ?? ''));
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setNote('');
    setAssignee(ticket?.assignee || 'Unassigned');
    setOverrideScore(String(ticket?.priorityScore ?? ''));
  }, [ticket?._id]);

  if (!ticket) {
    return null;
  }

  const sla = formatSlaRemaining(ticket.slaDueAt, ticket.status);

  async function handleTransition(toStatus) {
    setBusy(true);
    try {
      await onTransition(ticket._id, {
        toStatus,
        note: note.trim(),
        assignee: assignee.trim()
      });
      setNote('');
    } finally {
      setBusy(false);
    }
  }

  async function handleOverrideSave(e) {
    e.preventDefault();
    const numericScore = Number(overrideScore);
    if (Number.isNaN(numericScore)) {
      return;
    }
    const clamped = Math.max(0, Math.min(100, Math.round(numericScore)));
    let tier = 'low';
    if (clamped >= 75) {
      tier = 'critical';
    } else if (clamped >= 52) {
      tier = 'high';
    } else if (clamped >= 30) {
      tier = 'medium';
    }
    setBusy(true);
    try {
      await onUpdate(ticket._id, {
        priorityScore: clamped,
        priorityTier: tier,
        assignee: assignee.trim(),
        note: `Lead priority override set to ${clamped}`
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside
        className="drawer-panel"
        role="dialog"
        aria-modal="true"
        aria-label={`Ticket ${ticket.ticketKey}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span className="mono" style={{ fontWeight: 600, color: 'var(--accent-text)' }}>
                {ticket.ticketKey}
              </span>
              <span className={`pill tier-${ticket.priorityTier}`}>
                {getPriorityLabel(ticket.priorityTier)}
              </span>
              <span className="pill status-pill">{getStatusLabel(ticket.status)}</span>
            </div>
            <h2 style={{ margin: '10px 0 0', fontSize: 18, fontWeight: 600 }}>{ticket.title}</h2>
          </div>

          <button
            type="button"
            className="btn btn-subtle btn-icon"
            onClick={onClose}
            aria-label="Close details"
          >
            <X size={16} strokeWidth={1.6} />
          </button>
        </div>

        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 14 }}>
          {ticket.description || 'No description provided.'}
        </p>

        <div className="form-grid">
          <div className="breakdown-row">
            <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>Category</span>
            <span style={{ fontWeight: 500 }}>{getCategoryLabel(ticket.category)}</span>
          </div>
          <div className="breakdown-row">
            <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>Severity</span>
            <span style={{ fontWeight: 500 }}>{getSeverityLabel(ticket.severity)}</span>
          </div>
          <div className="breakdown-row">
            <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>Impact</span>
            <span style={{ fontWeight: 500 }}>{getImpactLabel(ticket.impact)}</span>
          </div>
          <div className="breakdown-row">
            <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>SLA state</span>
            <span className="mono" style={{ fontWeight: 500 }}>{sla.label}</span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>Score breakdown</h3>
            <span className="mono" style={{ fontWeight: 600 }}>
              {ticket.priorityScore} / 100
            </span>
          </div>
          <div className="breakdown-list">
            {(ticket.scoreBreakdown || []).map((item) => (
              <div className="breakdown-row" key={item.factor}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 500 }}>{item.factor}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', textTransform: 'capitalize' }}>
                    {String(item.value).replace('_', ' ')}
                  </div>
                </div>
                <span className="mono" style={{ fontWeight: 500, color: 'var(--accent-text)' }}>
                  +{item.points}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>
            Workflow handoff ({userRole})
          </h3>
          <div className="field">
            <label htmlFor="drawer-assignee" className="field-label">
              Assignee
            </label>
            <input
              id="drawer-assignee"
              type="text"
              className="input-box"
              value={assignee}
              onChange={(e) => setAssignee(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="drawer-note" className="field-label">
              Handoff note
            </label>
            <input
              id="drawer-note"
              type="text"
              className="input-box"
              placeholder="Optional context for next team"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          {allowedTransitions.length > 0 ? (
            <div className="chip-strip">
              {allowedTransitions.map((nextStatus) => (
                <button
                  key={nextStatus}
                  type="button"
                  className="btn btn-primary"
                  disabled={busy}
                  onClick={() => handleTransition(nextStatus)}
                >
                  <span>Move to {getStatusLabel(nextStatus)}</span>
                  <ArrowRight size={15} strokeWidth={1.6} aria-hidden="true" />
                </button>
              ))}
            </div>
          ) : (
            <div className="breakdown-row" style={{ color: 'var(--text-muted)', fontSize: 13 }}>
              No transitions permitted for the {userRole} role from {getStatusLabel(ticket.status)}.
            </div>
          )}
        </div>

        {userRole === 'lead' && (
          <form onSubmit={handleOverrideSave} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>Lead controls</h3>
            <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', flexWrap: 'wrap' }}>
              <div className="field" style={{ flex: 1, minWidth: 120 }}>
                <label htmlFor="lead-override-score" className="field-label">
                  Priority score override
                </label>
                <input
                  id="lead-override-score"
                  type="number"
                  min={0}
                  max={100}
                  className="input-box mono"
                  value={overrideScore}
                  onChange={(e) => setOverrideScore(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-surface" disabled={busy}>
                Apply score
              </button>
              <button
                type="button"
                className="btn btn-danger"
                disabled={busy}
                onClick={() => onDelete(ticket._id)}
              >
                <Trash2 size={15} strokeWidth={1.6} aria-hidden="true" />
                <span>Delete</span>
              </button>
            </div>
          </form>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>Audit log</h3>
          {(ticket.history || []).length === 0 ? (
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>No recorded events.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[...ticket.history].reverse().map((item, idx) => (
                <div className="history-item" key={`${item.at}-${idx}`}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                    <span style={{ fontWeight: 500 }}>
                      {item.actor} ({item.role})
                    </span>
                    <span className="mono" style={{ color: 'var(--text-muted)' }}>
                      {formatShortDate(item.at)}
                    </span>
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                    {item.action === 'transition'
                      ? `${getStatusLabel(item.fromStatus)} -> ${getStatusLabel(item.toStatus)}`
                      : item.action}
                    {item.note ? ` — ${item.note}` : ''}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
