export const DEFAULT_RULE_WEIGHTS = {
  severity: {
    outage: 35,
    degraded: 25,
    bug: 15,
    request: 8
  },
  impact: {
    organization: 30,
    department: 20,
    team: 12,
    single_user: 5
  },
  category: {
    security: 22,
    infrastructure: 20,
    data_pipeline: 16,
    billing: 14,
    access: 12,
    product: 10
  },
  slaTargetsHours: {
    outage: 4,
    degraded: 12,
    bug: 24,
    request: 48
  },
  tierThresholds: {
    critical: 75,
    high: 52,
    medium: 30
  }
};

export function mergeRuleWeights(override = {}) {
  return {
    severity: { ...DEFAULT_RULE_WEIGHTS.severity, ...(override.severity || {}) },
    impact: { ...DEFAULT_RULE_WEIGHTS.impact, ...(override.impact || {}) },
    category: { ...DEFAULT_RULE_WEIGHTS.category, ...(override.category || {}) },
    slaTargetsHours: { ...DEFAULT_RULE_WEIGHTS.slaTargetsHours, ...(override.slaTargetsHours || {}) },
    tierThresholds: { ...DEFAULT_RULE_WEIGHTS.tierThresholds, ...(override.tierThresholds || {}) }
  };
}

export function calculatePriorityScore(input = {}, ruleConfig = DEFAULT_RULE_WEIGHTS, now = new Date()) {
  const weights = mergeRuleWeights(ruleConfig);
  const severityKey = input.severity || 'bug';
  const impactKey = input.impact || 'team';
  const categoryKey = input.category || 'product';

  const severityPoints = Number(weights.severity[severityKey] ?? 0);
  const impactPoints = Number(weights.impact[impactKey] ?? 0);
  const categoryPoints = Number(weights.category[categoryKey] ?? 0);
  const slaHours = Number(input.slaHours || weights.slaTargetsHours[severityKey] || 24);

  let slaState = 'healthy';
  let slaPoints = 0;

  if (input.createdAt && slaHours > 0) {
    const createdMs = new Date(input.createdAt).getTime();
    const nowMs = new Date(now).getTime();
    if (!Number.isNaN(createdMs) && !Number.isNaN(nowMs) && nowMs > createdMs) {
      const elapsedHours = (nowMs - createdMs) / 3600000;
      const ratio = elapsedHours / slaHours;
      if (ratio >= 1) {
        slaState = 'breached';
        slaPoints = 15;
      } else if (ratio >= 0.75) {
        slaState = 'at_risk';
        slaPoints = 10;
      } else if (ratio >= 0.5) {
        slaState = 'elevated';
        slaPoints = 5;
      }
    }
  }

  const raw = severityPoints + impactPoints + categoryPoints + slaPoints;
  const score = Math.max(0, Math.min(100, Math.round(raw)));

  let priorityTier = 'low';
  if (score >= weights.tierThresholds.critical) {
    priorityTier = 'critical';
  } else if (score >= weights.tierThresholds.high) {
    priorityTier = 'high';
  } else if (score >= weights.tierThresholds.medium) {
    priorityTier = 'medium';
  }

  return {
    score,
    priorityTier,
    slaHours,
    breakdown: [
      { factor: 'Severity', value: severityKey, points: severityPoints },
      { factor: 'Impact', value: impactKey, points: impactPoints },
      { factor: 'Category', value: categoryKey, points: categoryPoints },
      { factor: 'SLA Pressure', value: slaState, points: slaPoints }
    ]
  };
}
