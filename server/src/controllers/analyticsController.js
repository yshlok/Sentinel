import Ticket from '../models/Ticket.js';
import { computeAnalytics } from '../services/analyticsService.js';

export async function getAnalytics(req, res) {
  const days = Number(req.query.days) || 14;
  const tickets = await Ticket.find({}).lean();
  const summary = computeAnalytics(tickets, { days });
  res.json(summary);
}
