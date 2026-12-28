import { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { CATEGORY_OPTIONS, IMPACT_OPTIONS, SEVERITY_OPTIONS } from '../utils/formatters.js';

export function NewTicketModal({ open, rules, onClose, onCreate }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('infrastructure');
  const [severity, setSeverity] = useState('degraded');
  const [impact, setImpact] = useState('department');
  const [tagsText, setTagsText] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const previewScore = useMemo(() => {
    if (!rules) {
      return 0;
    }
    const sev = Number(rules.severity?.[severity] || 0);
    const imp = Number(rules.impact?.[impact] || 0);
    const cat = Number(rules.category?.[category] || 0);
    return Math.min(100, sev + imp + cat);
  }, [rules, severity, impact, category]);

  if (!open) {
    return null;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim()) {
      setError('Enter a short issue summary before submitting.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const tags = tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      await onCreate({
        title: title.trim(),
        description: description.trim(),
        category,
        severity,
        impact,
        tags
      });
      setTitle('');
      setDescription('');
      setTagsText('');
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-label="Create issue ticket"
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>New triage ticket</h2>
            <p style={{ margin: '2px 0 0', fontSize: 13, color: 'var(--text-muted)' }}>
              Predicted base score: <span className="mono">{previewScore} / 100</span>
            </p>
          </div>
          <button
            type="button"
            className="btn btn-subtle btn-icon"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={16} strokeWidth={1.6} />
          </button>
        </div>

        {error && <div className="error-banner">{error}</div>}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field">
            <label htmlFor="new-title" className="field-label">
              Summary
            </label>
            <input
              id="new-title"
              type="text"
              className="input-box"
              placeholder="Webhook gateway returning 504 on EU cluster"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="new-desc" className="field-label">
              Details
            </label>
            <textarea
              id="new-desc"
              className="input-box"
              placeholder="Observed symptoms, affected endpoints, or reproduction notes"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="new-category" className="field-label">
                Category
              </label>
              <select
                id="new-category"
                className="input-box"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="new-severity" className="field-label">
                Severity
              </label>
              <select
                id="new-severity"
                className="input-box"
                value={severity}
                onChange={(e) => setSeverity(e.target.value)}
              >
                {SEVERITY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="new-impact" className="field-label">
                Impact scope
              </label>
              <select
                id="new-impact"
                className="input-box"
                value={impact}
                onChange={(e) => setImpact(e.target.value)}
              >
                {IMPACT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="new-tags" className="field-label">
                Tags (comma separated)
              </label>
              <input
                id="new-tags"
                type="text"
                className="input-box"
                placeholder="gateway, eu-west"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
            <button type="button" className="btn btn-subtle" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Create ticket'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
