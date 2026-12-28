import { describe, expect, test } from 'vitest';
import { formatSlaRemaining, getStatusLabel, getPriorityLabel } from '../src/utils/formatters.js';

describe('formatters', () => {
  test('formats overdue SLA cleanly', () => {
    const now = new Date('2026-12-28T12:00:00Z');
    const due = new Date('2026-12-28T09:30:00Z');
    expect(formatSlaRemaining(due, 'in_progress', now)).toEqual({
      label: '2h 30m overdue',
      state: 'breached'
    });
  });

  test('formats healthy remaining SLA cleanly', () => {
    const now = new Date('2026-12-28T12:00:00Z');
    const due = new Date('2026-12-28T18:15:00Z');
    expect(formatSlaRemaining(due, 'triaged', now)).toEqual({
      label: '6h 15m left',
      state: 'healthy'
    });
  });

  test('marks resolved tickets as met when resolved before SLA deadline', () => {
    const res = formatSlaRemaining('2026-12-28T18:00:00Z', 'resolved', new Date('2026-12-28T19:00:00Z'));
    expect(res.state).toBe('met');
    expect(res.label).toBe('Completed');
  });

  test('maps status and priority labels in plain English', () => {
    expect(getStatusLabel('in_review')).toBe('In review');
    expect(getPriorityLabel('critical')).toBe('Critical');
  });
});
