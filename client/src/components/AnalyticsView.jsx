import { useState } from 'react';

function ResolutionTrendChart({ points }) {
  const [activeIndex, setActiveIndex] = useState(null);
  const [showTable, setShowTable] = useState(false);

  const width = 680;
  const height = 240;
  const padLeft = 38;
  const padRight = 28;
  const padTop = 18;
  const padBottom = 34;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const maxHour = Math.max(8, ...points.map((p) => Math.max(p.avgHours, p.medianHours)));
  const niceMax = Math.ceil(maxHour / 4) * 4;

  const coords = points.map((pt, idx) => {
    const x = points.length <= 1 ? padLeft : padLeft + (idx / (points.length - 1)) * innerW;
    const yAvg = padTop + innerH - (pt.avgHours / niceMax) * innerH;
    const yMed = padTop + innerH - (pt.medianHours / niceMax) * innerH;
    return { ...pt, x, yAvg, yMed };
  });

  const avgPath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.yAvg.toFixed(1)}`)
    .join(' ');

  const medPath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.yMed.toFixed(1)}`)
    .join(' ');

  const areaPath = coords.length
    ? `${avgPath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`
    : '';

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
    value: Math.round(niceMax * ratio),
    y: padTop + innerH - ratio * innerH
  }));

  const labelStep = points.length > 14 ? 4 : points.length > 7 ? 2 : 1;
  const selectedPoint = activeIndex !== null ? coords[activeIndex] : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 12, color: 'var(--text-secondary)' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 14, height: 2, background: 'var(--accent)', display: 'inline-block' }} />
            Average hours
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 14, height: 0, borderTop: '2px dashed var(--high)', display: 'inline-block' }} />
            Median hours
          </span>
        </div>

        <button
          type="button"
          className="chip"
          aria-pressed={showTable}
          onClick={() => setShowTable((prev) => !prev)}
        >
          {showTable ? 'Show chart' : 'View data table'}
        </button>
      </div>

      {selectedPoint && !showTable && (
        <div className="breakdown-row" style={{ padding: '8px 12px', fontSize: 13 }}>
          <span style={{ fontWeight: 500 }}>{selectedPoint.label}</span>
          <span className="mono" style={{ color: 'var(--text-secondary)' }}>
            Resolved: {selectedPoint.resolvedCount} | Avg: {selectedPoint.avgHours}h | Median: {selectedPoint.medianHours}h
          </span>
        </div>
      )}

      {showTable ? (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ color: 'var(--text-muted)', textAlign: 'left' }}>
                <th style={{ padding: '8px 6px' }}>Date</th>
                <th style={{ padding: '8px 6px' }}>Resolved</th>
                <th style={{ padding: '8px 6px' }}>Avg (h)</th>
                <th style={{ padding: '8px 6px' }}>Median (h)</th>
              </tr>
            </thead>
            <tbody>
              {points.map((pt) => (
                <tr key={pt.date}>
                  <td style={{ padding: '6px' }}>{pt.label}</td>
                  <td className="mono" style={{ padding: '6px' }}>{pt.resolvedCount}</td>
                  <td className="mono" style={{ padding: '6px' }}>{pt.avgHours}</td>
                  <td className="mono" style={{ padding: '6px' }}>{pt.medianHours}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <svg
          viewBox={`0 0 ${width} ${height}`}
          style={{ width: '100%', height: 'auto', display: 'block' }}
          role="img"
          aria-label="Daily resolution time trend showing average and median hours"
        >
          <defs>
            <linearGradient id="sentinelAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.24" />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
            </linearGradient>
          </defs>

          {yTicks.map((tick) => (
            <g key={tick.value}>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={tick.y}
                y2={tick.y}
                stroke="var(--chart-grid)"
                strokeWidth="1"
              />
              <text
                x={padLeft - 8}
                y={tick.y + 4}
                textAnchor="end"
                fill="var(--text-muted)"
                fontSize="11"
                fontFamily="var(--font-mono)"
              >
                {tick.value}h
              </text>
            </g>
          ))}

          {areaPath && <path d={areaPath} fill="url(#sentinelAreaGrad)" />}
          {medPath && (
            <path
              d={medPath}
              fill="none"
              stroke="var(--high)"
              strokeWidth="1.75"
              strokeDasharray="4 4"
            />
          )}
          {avgPath && (
            <path
              d={avgPath}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {coords.map((pt, idx) => {
            const showLabel =
              idx === coords.length - 1 ||
              (idx % labelStep === 0 && coords.length - 1 - idx >= labelStep);
            return (
              <g key={pt.date}>
                {showLabel && (
                  <text
                    x={pt.x}
                    y={height - 10}
                    textAnchor="middle"
                    fill="var(--text-muted)"
                    fontSize="11"
                    fontFamily="var(--font-mono)"
                  >
                    {pt.label}
                  </text>
                )}

              <circle
                cx={pt.x}
                cy={pt.yAvg}
                r={activeIndex === idx ? 5.5 : 3.5}
                fill={activeIndex === idx ? 'var(--accent)' : 'var(--bg-surface)'}
                stroke="var(--accent)"
                strokeWidth="2"
              />

              <circle
                cx={pt.x}
                cy={pt.yAvg}
                r={14}
                fill="transparent"
                tabIndex={0}
                role="button"
                aria-label={`${pt.label}: average ${pt.avgHours} hours, median ${pt.medianHours} hours, ${pt.resolvedCount} resolved`}
                onMouseEnter={() => setActiveIndex(idx)}
                onMouseLeave={() => setActiveIndex(null)}
                onFocus={() => setActiveIndex(idx)}
                onBlur={() => setActiveIndex(null)}
              />
            </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}

export function AnalyticsView({ analytics, days, onDaysChange, loading }) {
  if (loading && !analytics) {
    return <div className="card-box">Loading analytics...</div>;
  }

  const trend = analytics?.resolutionTrend || [];
  const bottlenecks = analytics?.bottlenecks || [];
  const categories = analytics?.categoryTrends || [];

  const maxDwell = Math.max(1, ...bottlenecks.map((b) => b.avgDwellHours));
  const maxCategoryCount = Math.max(1, ...categories.map((c) => c.totalCount));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="analytics-grid">
        <div className="card-box">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Resolution time trend</h2>
              <p className="panel-caption">
                Average vs median turnaround in hours for resolved tickets
              </p>
            </div>

            <div className="chip-strip" role="group" aria-label="Time window">
              {[7, 14, 30].map((windowDays) => (
                <button
                  key={windowDays}
                  type="button"
                  className={`chip${days === windowDays ? ' active' : ''}`}
                  aria-pressed={days === windowDays}
                  onClick={() => onDaysChange(windowDays)}
                >
                  {windowDays}d
                </button>
              ))}
            </div>
          </div>

          <ResolutionTrendChart points={trend} />
        </div>

        <div className="card-box">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">SLA bottlenecks by stage</h2>
              <p className="panel-caption">
                Mean dwell time across active workflow stages
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {bottlenecks.map((stage) => {
              const pct = Math.min(100, Math.round((stage.avgDwellHours / maxDwell) * 100));
              return (
                <div
                  key={stage.stage}
                  className="breakdown-row"
                  style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontWeight: 500 }}>{stage.label}</span>
                      {stage.isBottleneck && (
                        <span className="pill tier-high" style={{ padding: '2px 8px', fontSize: 11 }}>
                          Bottleneck
                        </span>
                      )}
                    </div>
                    <span className="mono" style={{ fontSize: 13, fontWeight: 500 }}>
                      {stage.avgDwellHours}h avg
                    </span>
                  </div>

                  <div
                    style={{
                      height: 8,
                      borderRadius: 999,
                      background: 'var(--bg-surface)',
                      overflow: 'hidden'
                    }}
                  >
                    <div
                      style={{
                        width: `${pct}%`,
                        height: '100%',
                        borderRadius: 999,
                        background: stage.isBottleneck ? 'var(--high)' : 'var(--accent)',
                        transition: 'width 400ms var(--ease-out)'
                      }}
                    />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-muted)' }}>
                    <span>{stage.activeCount} active in stage</span>
                    <span className="mono">
                      {stage.breachedCount} breached
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="card-box">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Category trends</h2>
            <p className="panel-caption">
              Request volume, open load, SLA breach rate, and average rule score by area
            </p>
          </div>
        </div>

        {categories.length === 0 ? (
          <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>No category records available.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {categories.map((cat) => {
              const barPct = Math.round((cat.totalCount / maxCategoryCount) * 100);
              return (
                <div className="breakdown-row" key={cat.category} style={{ flexWrap: 'wrap', gap: 12 }}>
                  <div style={{ minWidth: 160, flex: '1 1 180px' }}>
                    <div style={{ fontWeight: 500 }}>{cat.label}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {cat.openCount} open / {cat.totalCount} total
                    </div>
                  </div>

                  <div style={{ flex: '2 1 220px', display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div
                      style={{
                        flex: 1,
                        height: 8,
                        borderRadius: 999,
                        background: 'var(--bg-surface)',
                        overflow: 'hidden'
                      }}
                    >
                      <div
                        style={{
                          width: `${barPct}%`,
                          height: '100%',
                          borderRadius: 999,
                          background: 'var(--accent)',
                          transition: 'width 400ms var(--ease-out)'
                        }}
                      />
                    </div>
                    <span className="mono" style={{ width: 32, textAlign: 'right', fontSize: 12 }}>
                      {cat.totalCount}
                    </span>
                  </div>

                  <div className="mono" style={{ display: 'flex', gap: 18, fontSize: 12, color: 'var(--text-secondary)' }}>
                    <span>Avg score {cat.avgScore}</span>
                    <span>Breach {cat.breachRate}%</span>
                    <span>Turnaround {cat.avgResolutionHours}h</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
