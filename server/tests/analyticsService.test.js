import { describe, expect, test } from 'vitest';
import { computeAnalytics } from '../src/services/analyticsService.js';

describe('computeAnalytics', () => {
  test('computes overview, median/avg resolution, bottlenecks, and category trends', () => {
    const now = new Date('2026-12-28T12:00:00Z');
    const tickets = [
      {
        ticketKey: 'SEN-101',
        category: 'infrastructure',
        severity: 'outage',
        priorityTier: 'critical',
        priorityScore: 90,
        status: 'resolved',
        slaHours: 4,
        slaDueAt: new Date('2026-12-27T14:00:00Z'),
        createdAt: new Date('2026-12-27T10:00:00Z'),
        resolvedAt: new Date('2026-12-27T13:00:00Z'),
        stageEnteredAt: new Date('2026-12-27T13:00:00Z'),
        stageDurationsMs: {
          incoming: 1800000,
          triaged: 1800000,
          in_progress: 5400000,
          in_review: 1800000
        }
      },
      {
        ticketKey: 'SEN-102',
        category: 'infrastructure',
        severity: 'degraded',
        priorityTier: 'high',
        priorityScore: 68,
        status: 'closed',
        slaHours: 12,
        slaDueAt: new Date('2026-12-28T10:00:00Z'),
        createdAt: new Date('2026-12-27T22:00:00Z'),
        resolvedAt: new Date('2026-12-28T11:00:00Z'),
        stageEnteredAt: new Date('2026-12-28T11:00:00Z'),
        stageDurationsMs: {
          incoming: 3600000,
          triaged: 10800000,
          in_progress: 28800000,
          in_review: 3600000
        }
      },
      {
        ticketKey: 'SEN-103',
        category: 'access',
        severity: 'bug',
        priorityTier: 'medium',
        priorityScore: 44,
        status: 'in_progress',
        slaHours: 24,
        slaDueAt: new Date('2026-12-28T10:00:00Z'),
        createdAt: new Date('2026-12-27T10:00:00Z'),
        stageEnteredAt: new Date('2026-12-27T18:00:00Z'),
        stageDurationsMs: {
          incoming: 7200000,
          triaged: 21600000
        }
      }
    ];

    const summary = computeAnalytics(tickets, { days: 7, now });

    expect(summary.overview.totalTickets).toBe(3);
    expect(summary.overview.openCount).toBe(1);
    expect(summary.overview.breachedCount).toBe(2);
    expect(summary.overview.avgResolutionHours).toBe(8);
    expect(summary.overview.medianResolutionHours).toBe(8);
    expect(summary.resolutionTrend).toHaveLength(7);

    const inProgressStage = summary.bottlenecks.find((b) => b.stage === 'in_progress');
    expect(inProgressStage.activeCount).toBe(1);
    expect(inProgressStage.isBottleneck).toBe(true);
    expect(inProgressStage.avgDwellHours).toBeGreaterThan(8);

    const infra = summary.categoryTrends.find((c) => c.category === 'infrastructure');
    expect(infra.totalCount).toBe(2);
    expect(infra.openCount).toBe(0);
    expect(infra.avgScore).toBe(79);
  });

  test('returns safe zeroed summary when ticket array is empty', () => {
    const summary = computeAnalytics([], { days: 7, now: new Date('2026-12-28T12:00:00Z') });

    expect(summary.overview.totalTickets).toBe(0);
    expect(summary.overview.slaComplianceRate).toBe(100);
    expect(summary.overview.avgResolutionHours).toBe(0);
    expect(summary.resolutionTrend).toHaveLength(7);
    expect(summary.bottlenecks).toHaveLength(4);
    expect(summary.categoryTrends).toEqual([]);
  });
});
