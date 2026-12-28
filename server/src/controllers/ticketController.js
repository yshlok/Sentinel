import mongoose from 'mongoose';
import Ticket from '../models/Ticket.js';
import { calculatePriorityScore } from '../services/scoringService.js';
import { getAllowedTransitions, validateTransition } from '../services/workflowService.js';
import {
  buildTicketFilter,
  buildTicketSort,
  generateNextTicketKey,
  getActiveRuleWeights
} from '../services/ticketQueryService.js';

const ACTIVE_STAGES = ['incoming', 'triaged', 'in_progress', 'in_review'];

export async function listTickets(req, res) {
  const now = new Date();
  const filter = buildTicketFilter(req.query, now);
  const sort = buildTicketSort(req.query.sort);
  const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 100));
  const page = Math.max(1, Number(req.query.page) || 1);
  const skip = (page - 1) * limit;

  const [tickets, total, allSummary] = await Promise.all([
    Ticket.find(filter).sort(sort).skip(skip).limit(limit).lean(),
    Ticket.countDocuments(filter),
    Ticket.find({}, 'status slaDueAt').lean()
  ]);

  const counts = {
    all: allSummary.length,
    incoming: 0,
    triaged: 0,
    in_progress: 0,
    in_review: 0,
    resolved: 0,
    closed: 0,
    breached: 0
  };

  for (const item of allSummary) {
    if (counts[item.status] !== undefined) {
      counts[item.status] += 1;
    }
    if (item.status !== 'resolved' && item.status !== 'closed' && item.slaDueAt && new Date(item.slaDueAt) < now) {
      counts.breached += 1;
    }
  }

  res.json({ tickets, total, counts });
}

export async function getTicket(req, res) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ error: 'Invalid ticket identifier' });
  }
  const ticket = await Ticket.findById(req.params.id).lean();
  if (!ticket) {
    return res.status(404).json({ error: 'Ticket not found' });
  }
  return res.json({
    ticket,
    allowedTransitions: getAllowedTransitions(req.user.role, ticket.status)
  });
}

export async function createTicket(req, res) {
  const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
  if (!title) {
    return res.status(400).json({ error: 'Ticket title is required' });
  }

  const now = new Date();
  const weights = await getActiveRuleWeights();
  const category = req.body.category || 'product';
  const severity = req.body.severity || 'bug';
  const impact = req.body.impact || 'team';
  const description = typeof req.body.description === 'string' ? req.body.description.trim() : '';
  const tags = Array.isArray(req.body.tags)
    ? req.body.tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 8)
    : [];

  const scoring = calculatePriorityScore(
    { category, severity, impact, createdAt: now },
    weights,
    now
  );

  const ticketKey = await generateNextTicketKey();
  const slaDueAt = new Date(now.getTime() + scoring.slaHours * 3600000);

  const ticket = await Ticket.create({
    ticketKey,
    title,
    description,
    category,
    severity,
    impact,
    status: 'incoming',
    priorityScore: scoring.score,
    priorityTier: scoring.priorityTier,
    scoreBreakdown: scoring.breakdown,
    slaHours: scoring.slaHours,
    slaDueAt,
    reporter: req.body.reporter || req.user.name,
    assignee: req.body.assignee || 'Unassigned',
    tags,
    stageEnteredAt: now,
    history: [
      {
        actor: req.user.name,
        role: req.user.role,
        action: 'created',
        fromStatus: '',
        toStatus: 'incoming',
        note: `Initial priority score ${scoring.score} (${scoring.priorityTier})`,
        at: now
      }
    ]
  });

  return res.status(201).json({
    ticket,
    allowedTransitions: getAllowedTransitions(req.user.role, ticket.status)
  });
}

export async function updateTicket(req, res) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ error: 'Invalid ticket identifier' });
  }
  const ticket = await Ticket.findById(req.params.id);
  if (!ticket) {
    return res.status(404).json({ error: 'Ticket not found' });
  }

  const now = new Date();
  if (typeof req.body.title === 'string' && req.body.title.trim()) {
    ticket.title = req.body.title.trim();
  }
  if (typeof req.body.description === 'string') {
    ticket.description = req.body.description.trim();
  }
  if (req.body.category) {
    ticket.category = req.body.category;
  }
  if (req.body.severity) {
    ticket.severity = req.body.severity;
  }
  if (req.body.impact) {
    ticket.impact = req.body.impact;
  }
  if (typeof req.body.assignee === 'string') {
    ticket.assignee = req.body.assignee.trim() || 'Unassigned';
  }
  if (Array.isArray(req.body.tags)) {
    ticket.tags = req.body.tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 8);
  }

  const weights = await getActiveRuleWeights();

  if (req.user.role === 'lead' && typeof req.body.priorityScore === 'number') {
    ticket.priorityScore = Math.max(0, Math.min(100, Math.round(req.body.priorityScore)));
    ticket.priorityTier = req.body.priorityTier || ticket.priorityTier;
    ticket.priorityOverride = true;
  } else if (!ticket.priorityOverride) {
    const scoring = calculatePriorityScore(
      {
        category: ticket.category,
        severity: ticket.severity,
        impact: ticket.impact,
        createdAt: ticket.createdAt,
        slaHours: req.user.role === 'lead' && req.body.slaHours ? Number(req.body.slaHours) : undefined
      },
      weights,
      now
    );
    ticket.priorityScore = scoring.score;
    ticket.priorityTier = scoring.priorityTier;
    ticket.scoreBreakdown = scoring.breakdown;
    ticket.slaHours = scoring.slaHours;
    ticket.slaDueAt = new Date(new Date(ticket.createdAt).getTime() + scoring.slaHours * 3600000);
  }

  ticket.history.push({
    actor: req.user.name,
    role: req.user.role,
    action: 'updated',
    fromStatus: ticket.status,
    toStatus: ticket.status,
    note: req.body.note ? String(req.body.note).trim() : 'Ticket fields updated',
    at: now
  });

  await ticket.save();

  return res.json({
    ticket,
    allowedTransitions: getAllowedTransitions(req.user.role, ticket.status)
  });
}

export async function transitionTicket(req, res) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ error: 'Invalid ticket identifier' });
  }
  const ticket = await Ticket.findById(req.params.id);
  if (!ticket) {
    return res.status(404).json({ error: 'Ticket not found' });
  }

  const toStatus = req.body.toStatus;
  const check = validateTransition(req.user.role, ticket.status, toStatus);
  if (!check.allowed) {
    return res.status(check.statusCode).json({ error: check.reason });
  }

  const now = new Date();
  const prevStatus = ticket.status;

  if (ACTIVE_STAGES.includes(prevStatus) && ticket.stageEnteredAt) {
    const elapsedMs = Math.max(0, now.getTime() - new Date(ticket.stageEnteredAt).getTime());
    const currentTotal = Number(ticket.stageDurationsMs?.[prevStatus] || 0);
    ticket.set(`stageDurationsMs.${prevStatus}`, currentTotal + elapsedMs);
  }

  ticket.status = toStatus;
  ticket.stageEnteredAt = now;

  if (typeof req.body.assignee === 'string' && req.body.assignee.trim()) {
    ticket.assignee = req.body.assignee.trim();
  }

  if (toStatus === 'resolved') {
    ticket.resolvedAt = now;
  } else if (toStatus === 'closed') {
    if (!ticket.resolvedAt) {
      ticket.resolvedAt = now;
    }
    ticket.closedAt = now;
  } else if (toStatus === 'incoming' || toStatus === 'triaged') {
    ticket.resolvedAt = null;
    ticket.closedAt = null;
  }

  if (!ticket.priorityOverride) {
    const weights = await getActiveRuleWeights();
    const scoring = calculatePriorityScore(
      {
        category: ticket.category,
        severity: ticket.severity,
        impact: ticket.impact,
        createdAt: ticket.createdAt,
        slaHours: ticket.slaHours
      },
      weights,
      now
    );
    ticket.priorityScore = scoring.score;
    ticket.priorityTier = scoring.priorityTier;
    ticket.scoreBreakdown = scoring.breakdown;
  }

  ticket.history.push({
    actor: req.user.name,
    role: req.user.role,
    action: 'transition',
    fromStatus: prevStatus,
    toStatus,
    note: typeof req.body.note === 'string' ? req.body.note.trim() : '',
    at: now
  });

  await ticket.save();

  return res.json({
    ticket,
    allowedTransitions: getAllowedTransitions(req.user.role, ticket.status)
  });
}

export async function deleteTicket(req, res) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ error: 'Invalid ticket identifier' });
  }
  const deleted = await Ticket.findByIdAndDelete(req.params.id);
  if (!deleted) {
    return res.status(404).json({ error: 'Ticket not found' });
  }
  return res.json({ deleted: true });
}
