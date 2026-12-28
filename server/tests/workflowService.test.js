import { describe, expect, test } from 'vitest';
import { getAllowedTransitions, validateTransition } from '../src/services/workflowService.js';

describe('workflowService', () => {
  test('returns allowed handoffs for ops role from incoming', () => {
    expect(getAllowedTransitions('ops', 'incoming')).toEqual(['triaged', 'in_progress']);
  });

  test('blocks tech role from closing a resolved ticket directly', () => {
    const res = validateTransition('tech', 'resolved', 'closed');
    expect(res.allowed).toBe(false);
    expect(res.statusCode).toBe(403);
  });

  test('allows tech role to move in_progress ticket to in_review', () => {
    const res = validateTransition('tech', 'in_progress', 'in_review');
    expect(res.allowed).toBe(true);
  });

  test('allows lead role to close a resolved ticket', () => {
    const res = validateTransition('lead', 'resolved', 'closed');
    expect(res.allowed).toBe(true);
  });

  test('rejects invalid target status or noop transition with 400', () => {
    const same = validateTransition('lead', 'triaged', 'triaged');
    expect(same.allowed).toBe(false);
    expect(same.statusCode).toBe(400);

    const invalid = validateTransition('lead', 'triaged', 'archived');
    expect(invalid.allowed).toBe(false);
    expect(invalid.statusCode).toBe(400);
  });
});
