const CSV_HEADERS = [
  'Ticket Key',
  'Title',
  'Category',
  'Severity',
  'Impact',
  'Status',
  'Priority Tier',
  'Priority Score',
  'SLA Hours',
  'SLA Due',
  'Reporter',
  'Assignee',
  'Created At',
  'Resolved At'
];

export function sanitizeCsvCell(value) {
  if (value === null || value === undefined) {
    return '';
  }
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function formatDateIso(dateValue) {
  if (!dateValue) {
    return '';
  }
  const parsed = new Date(dateValue);
  return Number.isNaN(parsed.getTime()) ? '' : parsed.toISOString();
}

export function buildTicketsCsv(tickets = []) {
  const headerLine = CSV_HEADERS.map((h) => sanitizeCsvCell(h)).join(',');
  const rows = tickets.map((t) =>
    [
      t.ticketKey,
      t.title,
      t.category,
      t.severity,
      t.impact,
      t.status,
      t.priorityTier,
      t.priorityScore,
      t.slaHours,
      formatDateIso(t.slaDueAt),
      t.reporter,
      t.assignee,
      formatDateIso(t.createdAt),
      formatDateIso(t.resolvedAt)
    ]
      .map((cell) => sanitizeCsvCell(cell))
      .join(',')
  );

  return [headerLine, ...rows].join('\n');
}

export function buildTicketsJson(tickets = [], filters = {}) {
  return {
    exportedAt: new Date().toISOString(),
    count: tickets.length,
    filters,
    tickets: tickets.map((t) => ({
      ticketKey: t.ticketKey,
      title: t.title,
      category: t.category,
      severity: t.severity,
      impact: t.impact,
      status: t.status,
      priorityTier: t.priorityTier,
      priorityScore: t.priorityScore,
      slaHours: t.slaHours,
      slaDueAt: t.slaDueAt || null,
      reporter: t.reporter || '',
      assignee: t.assignee || '',
      tags: t.tags || [],
      createdAt: t.createdAt || null,
      resolvedAt: t.resolvedAt || null
    }))
  };
}
