import { describe, expect, test } from 'vitest';
import { calculatePriorityScore, DEFAULT_RULE_WEIGHTS } from '../src/services/scoringService.js';

describe('calculatePriorityScore', () => {
  test('scores critical outage across organization with SLA pressure at max bounds', () => {
    const createdAt = new Date('2026-12-28T10:00:00Z');
    const now = new Date('2026-12-28T15:00:00Z');

    const result = calculatePriorityScore(
      {
        severity: 'outage',
        impact: 'organization',
        category: 'security',
        createdAt
      },
      DEFAULT_RULE_WEIGHTS,
      now
    );

    expect(result.score).toBe(100);
    expect(result.priorityTier).toBe('critical');
    expect(result.slaHours).toBe(4);
    expect(result.breakdown).toEqual([
      { factor: 'Severity', value: 'outage', points: 35 },
      { factor: 'Impact', value: 'organization', points: 30 },
      { factor: 'Category', value: 'security', points: 22 },
      { factor: 'SLA Pressure', value: 'breached', points: 15 }
    ]);
  });

  test('scores low impact feature request as low priority without SLA bonus', () => {
    const now = new Date('2026-12-28T12:00:00Z');

    const result = calculatePriorityScore(
      {
        severity: 'request',
        impact: 'single_user',
        category: 'product',
        createdAt: new Date('2026-12-28T11:00:00Z')
      },
      DEFAULT_RULE_WEIGHTS,
      now
    );

    expect(result.score).toBe(23);
    expect(result.priorityTier).toBe('low');
    expect(result.slaHours).toBe(48);
    expect(result.breakdown[3]).toEqual({
      factor: 'SLA Pressure',
      value: 'healthy',
      points: 0
    });
  });

  test('applies approaching SLA bonus at 75 percent elapsed time', () => {
    const createdAt = new Date('2026-12-28T00:00:00Z');
    const now = new Date('2026-12-28T09:00:00Z');

    const result = calculatePriorityScore(
      {
        severity: 'degraded',
        impact: 'department',
        category: 'billing',
        createdAt
      },
      DEFAULT_RULE_WEIGHTS,
      now
    );

    expect(result.score).toBe(69);
    expect(result.priorityTier).toBe('high');
    expect(result.breakdown[3]).toEqual({
      factor: 'SLA Pressure',
      value: 'at_risk',
      points: 10
    });
  });

  test('handles unknown fields safely without producing NaN', () => {
    const result = calculatePriorityScore({
      severity: 'unknown',
      impact: 'unknown',
      category: 'unknown'
    });

    expect(result.score).toBe(0);
    expect(result.priorityTier).toBe('low');
    expect(result.slaHours).toBe(24);
  });
});
