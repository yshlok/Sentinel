import Ticket from '../models/Ticket.js';
import { buildTicketsCsv, buildTicketsJson } from '../services/exportService.js';
import { buildTicketFilter, buildTicketSort } from '../services/ticketQueryService.js';

export async function exportReport(req, res) {
  const format = req.query.format === 'json' ? 'json' : 'csv';
  const filter = buildTicketFilter(req.query);
  const sort = buildTicketSort(req.query.sort);
  const tickets = await Ticket.find(filter).sort(sort).lean();

  if (format === 'json') {
    const payload = buildTicketsJson(tickets, {
      search: req.query.search || '',
      status: req.query.status || 'all',
      priority: req.query.priority || 'all',
      category: req.query.category || 'all',
      sla: req.query.sla || 'all'
    });
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="sentinel-report.json"');
    return res.send(JSON.stringify(payload, null, 2));
  }

  const csv = buildTicketsCsv(tickets);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="sentinel-report.csv"');
  return res.send(csv);
}
