import { useEffect, useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';

export function RulesView({ rules, userRole, onSave }) {
  const [draft, setDraft] = useState(rules);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(rules);
  }, [rules]);

  if (!draft) {
    return <div className="card-box">Loading rule weights...</div>;
  }

  const canEdit = userRole === 'lead';

  function updateField(section, key, val) {
    const parsed = Math.max(0, Number(val) || 0);
    setDraft((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [key]: parsed
      }
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!canEdit) {
      return;
    }
    setSaving(true);
    try {
      await onSave(draft);
    } finally {
      setSaving(false);
    }
  }

  const sections = [
    { key: 'severity', title: 'Severity weights' },
    { key: 'impact', title: 'Impact weights' },
    { key: 'category', title: 'Category weights' },
    { key: 'slaTargetsHours', title: 'SLA target windows (hours)' }
  ];

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="card-box" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 className="panel-title">Priority rule weights</h2>
          <p className="panel-caption">
            {canEdit
              ? 'Saving changes immediately re-scores all open tickets.'
              : 'Read-only view. Switch to the Lead role to modify scoring weights.'}
          </p>
        </div>

        {canEdit && (
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn btn-surface"
              onClick={() => setDraft(rules)}
            >
              <RotateCcw size={15} strokeWidth={1.6} aria-hidden="true" />
              <span>Reset</span>
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={15} strokeWidth={1.6} aria-hidden="true" />
              <span>{saving ? 'Saving...' : 'Save and rescore'}</span>
            </button>
          </div>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
        {sections.map((section) => (
          <div className="card-box" key={section.key}>
            <h3 style={{ margin: '0 0 14px', fontSize: 15, fontWeight: 600 }}>{section.title}</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {Object.entries(draft[section.key] || {}).map(([fieldKey, val]) => (
                <div className="breakdown-row" key={fieldKey}>
                  <label
                    htmlFor={`rule-${section.key}-${fieldKey}`}
                    style={{ textTransform: 'capitalize', fontWeight: 500 }}
                  >
                    {fieldKey.replace('_', ' ')}
                  </label>
                  <input
                    id={`rule-${section.key}-${fieldKey}`}
                    type="number"
                    min={0}
                    max={100}
                    disabled={!canEdit}
                    className="input-box mono"
                    style={{ width: 84, textAlign: 'right' }}
                    value={val}
                    onChange={(e) => updateField(section.key, fieldKey, e.target.value)}
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </form>
  );
}
