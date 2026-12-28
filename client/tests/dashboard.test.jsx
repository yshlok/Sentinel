import { describe, expect, test, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ThemeProvider, useTheme } from '../src/context/ThemeContext.jsx';
import { TriageQueueView } from '../src/components/TriageQueueView.jsx';
import { TicketDrawer } from '../src/components/TicketDrawer.jsx';
import { AnalyticsView } from '../src/components/AnalyticsView.jsx';

const sampleTickets = [
  {
    _id: 't1',
    ticketKey: 'SEN-101',
    title: 'EU checkout webhooks timing out',
    description: 'Callbacks timing out on edge proxy',
    category: 'billing',
    severity: 'outage',
    impact: 'organization',
    status: 'incoming',
    priorityScore: 79,
    priorityTier: 'critical',
    slaHours: 4,
    slaDueAt: new Date(Date.now() + 3600000 * 2).toISOString(),
    assignee: 'Unassigned',
    reporter: 'Riya Patel',
    tags: ['payments'],
    scoreBreakdown: [
      { factor: 'Severity', value: 'outage', points: 35 },
      { factor: 'Impact', value: 'organization', points: 30 },
      { factor: 'Category', value: 'billing', points: 14 },
      { factor: 'SLA Pressure', value: 'healthy', points: 0 }
    ],
    history: [],
    createdAt: new Date().toISOString()
  }
];

function ThemeToggleHarness() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button type="button" onClick={toggleTheme}>
      theme:{theme}
    </button>
  );
}

describe('Dashboard UI components', () => {
  test('renders queue rows and triggers selection when clicked', () => {
    const onSelect = vi.fn();
    const onFilterChange = vi.fn();

    render(
      <ThemeProvider>
        <TriageQueueView
          tickets={sampleTickets}
          counts={{ all: 1, incoming: 1, triaged: 0, in_progress: 0, in_review: 0, resolved: 0, closed: 0, breached: 0 }}
          filters={{ search: '', status: 'all', priority: 'all', category: 'all', sla: 'all', sort: 'score_desc' }}
          loading={false}
          onFilterChange={onFilterChange}
          onSelectTicket={onSelect}
        />
      </ThemeProvider>
    );

    expect(screen.getByText('SEN-101')).toBeInTheDocument();
    expect(screen.getByText('EU checkout webhooks timing out')).toBeInTheDocument();
    expect(screen.getByText('79')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /SEN-101/i }));
    expect(onSelect).toHaveBeenCalledWith(sampleTickets[0]);
  });

  test('renders rule score breakdown and allowed workflow transitions in TicketDrawer', async () => {
    const onTransition = vi.fn().mockResolvedValue(undefined);

    render(
      <ThemeProvider>
        <TicketDrawer
          ticket={sampleTickets[0]}
          allowedTransitions={['triaged', 'in_progress']}
          userRole="ops"
          onClose={vi.fn()}
          onTransition={onTransition}
          onUpdate={vi.fn()}
          onDelete={vi.fn()}
        />
      </ThemeProvider>
    );

    expect(screen.getByText('Score breakdown')).toBeInTheDocument();
    expect(screen.getByText('+35')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Move to Triaged/i }));

    await waitFor(() => {
      expect(onTransition).toHaveBeenCalledWith('t1', {
        toStatus: 'triaged',
        note: '',
        assignee: 'Unassigned'
      });
    });
  });

  test('renders analytics bottlenecks, category trends, and data table toggle', () => {
    const onDaysChange = vi.fn();
    const analytics = {
      resolutionTrend: [
        { date: '2026-12-27', label: 'Dec 27', resolvedCount: 2, avgHours: 10, medianHours: 9 },
        { date: '2026-12-28', label: 'Dec 28', resolvedCount: 1, avgHours: 6, medianHours: 6 }
      ],
      bottlenecks: [
        { stage: 'incoming', label: 'Incoming', activeCount: 2, breachedCount: 0, avgDwellHours: 1.5, isBottleneck: false },
        { stage: 'in_progress', label: 'In Progress', activeCount: 4, breachedCount: 1, avgDwellHours: 9.2, isBottleneck: true }
      ],
      categoryTrends: [
        { category: 'infrastructure', label: 'Infrastructure', totalCount: 5, openCount: 2, breachRate: 20, avgScore: 76, avgResolutionHours: 8.5 }
      ]
    };

    render(
      <ThemeProvider>
        <AnalyticsView analytics={analytics} days={14} onDaysChange={onDaysChange} loading={false} />
      </ThemeProvider>
    );

    expect(screen.getByText('Bottleneck')).toBeInTheDocument();
    expect(screen.getByText('Infrastructure')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '7d' }));
    expect(onDaysChange).toHaveBeenCalledWith(7);

    fireEvent.click(screen.getByRole('button', { name: 'View data table' }));
    expect(screen.getByRole('table')).toBeInTheDocument();
  });

  test('toggles light and dark theme attribute on root element', () => {
    render(
      <ThemeProvider>
        <ThemeToggleHarness />
      </ThemeProvider>
    );

    const btn = screen.getByRole('button');
    const first = btn.textContent;
    fireEvent.click(btn);
    expect(btn.textContent).not.toBe(first);
    expect(document.documentElement.dataset.theme).toMatch(/light|dark/);
  });
});
