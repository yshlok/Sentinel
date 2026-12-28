import { Download, FileJson } from 'lucide-react';
import {
  CATEGORY_OPTIONS,
  PRIORITY_OPTIONS,
  STATUS_OPTIONS,
  formatShortDate,
  getCategoryLabel,
  getPriorityLabel,
  getStatusLabel
} from '../utils/formatters.js';

export function ReportsView({ tickets, filters, onFilterChange, onExport, exporting }) {
  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="control-surface">
        <div className="filter-row">
          <input
            type="search"
            className="input-box"
            aria-label="Filter export by keyword"
            placeholder="Filter report by keyword"
            value={filters.search}
            onChange={(e) => onFilterChange({ search: e.target.value })}
          />

          <select
            className="input-box"
            aria-label="Export status filter"
            value={filters.status}
            onChange={(e) => onFilterChange({ status: e.target.value })}
          >
            <option value="all">All statuses</option>
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            className="input-box"
            aria-label="Export priority filter"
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
            aria-label="Export category filter"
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

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn btn-primary"
              disabled={exporting}
              onClick={() => onExport('csv')}
              style={{ flex: 1 }}
            >
              <Download size={15} strokeWidth={1.6} aria-hidden="true" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              className="btn btn-surface"
              disabled={exporting}
              onClick={() => onExport('json')}
              style={{ flex: 1 }}
            >
              <FileJson size={15} strokeWidth={1.6} aria-hidden="true" />
              <span>JSON</span>
            </button>
          </div>
        </div>
      </div>

      <div className="card-box">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Report preview</h2>
            <p className="panel-caption">
              Showing {tickets.length} matching records ready for handoff export
            </p>
          </div>
        </div>

        <div className="reports-table-wrap" style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ textAlign: 'left', color: 'var(--text-muted)' }}>
                <th style={{ padding: '10px 8px' }}>Key</th>
                <th style={{ padding: '10px 8px' }}>Summary</th>
                <th style={{ padding: '10px 8px' }}>Category</th>
                <th style={{ padding: '10px 8px' }}>Priority</th>
                <th style={{ padding: '10px 8px' }}>Status</th>
                <th style={{ padding: '10px 8px' }}>Score</th>
                <th style={{ padding: '10px 8px' }}>Created</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((t) => (
                <tr key={t._id}>
                  <td className="mono" style={{ padding: '10px 8px', color: 'var(--accent-text)' }}>
                    {t.ticketKey}
                  </td>
                  <td style={{ padding: '10px 8px', maxWidth: 340 }}>{t.title}</td>
                  <td style={{ padding: '10px 8px', color: 'var(--text-secondary)' }}>
                    {getCategoryLabel(t.category)}
                  </td>
                  <td style={{ padding: '10px 8px' }}>{getPriorityLabel(t.priorityTier)}</td>
                  <td style={{ padding: '10px 8px', color: 'var(--text-secondary)' }}>
                    {getStatusLabel(t.status)}
                  </td>
                  <td className="mono" style={{ padding: '10px 8px' }}>{t.priorityScore}</td>
                  <td className="mono" style={{ padding: '10px 8px', color: 'var(--text-muted)' }}>
                    {formatShortDate(t.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="reports-mobile-list">
          {tickets.map((t) => (
            <div className="breakdown-row" key={t._id} style={{ flexDirection: 'column', alignItems: 'stretch', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span className="mono" style={{ color: 'var(--accent-text)', fontWeight: 500 }}>{t.ticketKey}</span>
                <span className="mono" style={{ fontWeight: 500 }}>Score {t.priorityScore}</span>
              </div>
              <div style={{ fontWeight: 500 }}>{t.title}</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: 12, color: 'var(--text-secondary)' }}>
                <span>{getCategoryLabel(t.category)}</span>
                <span>{getPriorityLabel(t.priorityTier)}</span>
                <span>{getStatusLabel(t.status)}</span>
                <span className="mono" style={{ color: 'var(--text-muted)' }}>{formatShortDate(t.createdAt)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
