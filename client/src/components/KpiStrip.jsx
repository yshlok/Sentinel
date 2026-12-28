import { AlertTriangle, Clock3, Flame, Layers } from 'lucide-react';

export function KpiStrip({ overview, counts }) {
  const openCount = overview?.openCount ?? (counts ? counts.all - (counts.resolved + counts.closed) : 0);
  const criticalCount = overview?.criticalOpenCount ?? 0;
  const breachedCount = overview?.breachedCount ?? counts?.breached ?? 0;
  const medianHours = overview?.medianResolutionHours ?? 0;
  const compliance = overview?.slaComplianceRate ?? 100;

  const items = [
    {
      label: 'Open queue',
      value: openCount,
      meta: `${counts?.all ?? overview?.totalTickets ?? 0} total tracked`,
      icon: Layers,
      tone: 'var(--accent-text)'
    },
    {
      label: 'Critical active',
      value: criticalCount,
      meta: 'Score 75+ priority',
      icon: Flame,
      tone: 'var(--critical)'
    },
    {
      label: 'SLA breaches',
      value: breachedCount,
      meta: `${compliance}% SLA compliance`,
      icon: AlertTriangle,
      tone: breachedCount > 0 ? 'var(--high)' : 'var(--low)'
    },
    {
      label: 'Median resolution',
      value: `${medianHours}h`,
      meta: `Avg ${overview?.avgResolutionHours ?? 0}h across closed`,
      icon: Clock3,
      tone: 'var(--accent-text)'
    }
  ];

  return (
    <section className="kpi-grid" aria-label="Operational summary">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div className="card-hover-wrap" key={item.label}>
            <div className="kpi-card card-hover-inner">
              <div className="kpi-label">
                <span>{item.label}</span>
                <Icon size={16} strokeWidth={1.6} style={{ color: item.tone }} aria-hidden="true" />
              </div>
              <div className="kpi-value mono">{item.value}</div>
              <div className="kpi-meta">{item.meta}</div>
            </div>
          </div>
        );
      })}
    </section>
  );
}
