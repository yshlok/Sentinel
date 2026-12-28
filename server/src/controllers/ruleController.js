import RuleConfig from '../models/RuleConfig.js';
import Ticket from '../models/Ticket.js';
import { calculatePriorityScore, mergeRuleWeights } from '../services/scoringService.js';

export async function getRules(req, res) {
  const stored = await RuleConfig.findOne({ key: 'default' }).lean();
  res.json({ rules: mergeRuleWeights(stored || {}) });
}

export async function updateRules(req, res) {
  const current = await RuleConfig.findOne({ key: 'default' }).lean();
  const base = mergeRuleWeights(current || {});

  const nextRules = {
    severity: { ...base.severity, ...(req.body.severity || {}) },
    impact: { ...base.impact, ...(req.body.impact || {}) },
    category: { ...base.category, ...(req.body.category || {}) },
    slaTargetsHours: { ...base.slaTargetsHours, ...(req.body.slaTargetsHours || {}) },
    tierThresholds: { ...base.tierThresholds, ...(req.body.tierThresholds || {}) }
  };

  await RuleConfig.findOneAndUpdate(
    { key: 'default' },
    { key: 'default', ...nextRules },
    { upsert: true, new: true }
  );

  const now = new Date();
  const openTickets = await Ticket.find({
    status: { $nin: ['resolved', 'closed'] },
    priorityOverride: { $ne: true }
  });

  for (const ticket of openTickets) {
    const scoring = calculatePriorityScore(
      {
        category: ticket.category,
        severity: ticket.severity,
        impact: ticket.impact,
        createdAt: ticket.createdAt
      },
      nextRules,
      now
    );
    ticket.priorityScore = scoring.score;
    ticket.priorityTier = scoring.priorityTier;
    ticket.scoreBreakdown = scoring.breakdown;
    ticket.slaHours = scoring.slaHours;
    ticket.slaDueAt = new Date(new Date(ticket.createdAt).getTime() + scoring.slaHours * 3600000);
    await ticket.save();
  }

  res.json({ rules: nextRules, rescoredCount: openTickets.length });
}
