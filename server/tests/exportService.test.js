import { describe, expect, test } from 'vitest';
import { buildTicketsCsv, buildTicketsJson, sanitizeCsvCell } from '../src/services/exportService.js';

describe('exportService', () => {
  test('neutralizes spreadsheet formula injection prefixes and escapes commas and quotes', () => {
    expect(sanitizeCsvCell('=CMD("calc")')).toBe(`"'=CMD(""calc"")"`);
    expect(sanitizeCsvCell('+1-555-0100')).toBe("'+1-555-0100");
    expect(sanitizeCsvCell('-alert')).toBe("'-alert");
    expect(sanitizeCsvCell('@SUM(A1:A2)')).toBe("'@SUM(A1:A2)");
    expect(sanitizeCsvCell('Gateway, primary')).toBe('"Gateway, primary"');
  });

  test('builds valid CSV report from tickets', () => {
    const csv = buildTicketsCsv([
      {
        ticketKey: 'SEN-204',
        title: '=malicious, issue',
        category: 'security',
        severity: 'outage',
        impact: 'organization',
        status: 'triaged',
        priorityTier: 'critical',
        priorityScore: 92,
        slaHours: 4,
        slaDueAt: new Date('2026-12-28T16:00:00Z'),
        reporter: 'Ada Lovelace',
        assignee: 'Ops Team',
        createdAt: new Date('2026-12-28T12:00:00Z'),
        resolvedAt: null
      }
    ]);

    const lines = csv.split('\n');
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain('Ticket Key,Title,Category');
    expect(lines[1]).toContain('SEN-204');
    expect(lines[1]).toContain(`"'=malicious, issue"`);
  });

  test('builds structured JSON report with filter metadata', () => {
    const report = buildTicketsJson(
      [{ ticketKey: 'SEN-1', title: 'Timeout', status: 'incoming' }],
      { status: 'incoming' }
    );

    expect(report.count).toBe(1);
    expect(report.filters).toEqual({ status: 'incoming' });
    expect(report.tickets[0].ticketKey).toBe('SEN-1');
  });
});
