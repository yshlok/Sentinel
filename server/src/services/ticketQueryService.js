import RuleConfig from '../models/RuleConfig.js';
import Ticket from '../models/Ticket.js';
import { mergeRuleWeights } from './scoringService.js';

export function buildTicketFilter(query = {}, now = new Date()) {
  const filter = {};
  const search = typeof query.search === 'string' ? query.search.trim() : '';

  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = new RegExp(escaped, 'i');
    filter.$or = [
      { ticketKey: pattern },
      { title: pattern },
      { description: pattern },
      { reporter: pattern },
      { assignee: pattern },
      { tags: pattern }
    ];
  }

  if (query.status && query.status !== 'all') {
    filter.status = query.status;
  }

  if (query.priority && query.priority !== 'all') {
    filter.priorityTier = query.priority;
  }

  if (query.category && query.category !== 'all') {
    filter.category = query.category;
  }

  if (query.sla === 'breached') {
    filter.status = { $nin: ['resolved', 'closed'] };
    filter.slaDueAt = { $lt: now };
  } else if (query.sla === 'at_risk') {
    const soon = new Date(now.getTime() + 4 * 3600000);
    filter.status = { $nin: ['resolved', 'closed'] };
    filter.slaDueAt = { $gte: now, $lte: soon };
  } else if (query.sla === 'healthy') {
    const soon = new Date(now.getTime() + 4 * 3600000);
    filter.$and = [
      {
        $or: [
          { status: { $in: ['resolved', 'closed'] } },
          { slaDueAt: { $gt: soon } }
        ]
      }
    ];
  }

  return filter;
}

export function buildTicketSort(sortKey = 'score_desc') {
  const sortMap = {
    score_desc: { priorityScore: -1, createdAt: -1 },
    score_asc: { priorityScore: 1, createdAt: -1 },
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    sla_asc: { slaDueAt: 1 }
  };
  return sortMap[sortKey] || sortMap.score_desc;
}

export async function getActiveRuleWeights() {
  const stored = await RuleConfig.findOne({ key: 'default' }).lean();
  return mergeRuleWeights(stored || {});
}

export async function generateNextTicketKey() {
  const existing = await Ticket.find({}, 'ticketKey').lean();
  let maxNumber = 100;
  for (const item of existing) {
    const match = /^SEN-(\d+)$/.exec(item.ticketKey || '');
    if (match) {
      const num = Number(match[1]);
      if (num > maxNumber) {
        maxNumber = num;
      }
    }
  }
  return `SEN-${maxNumber + 1}`;
}
