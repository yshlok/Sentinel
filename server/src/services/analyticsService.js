const STAGE_LABELS = {
  incoming: 'Incoming',
  triaged: 'Triaged',
  in_progress: 'In Progress',
  in_review: 'In Review'
};

const CATEGORY_LABELS = {
  infrastructure: 'Infrastructure',
  security: 'Security',
  data_pipeline: 'Data Pipeline',
  billing: 'Billing',
  access: 'Access',
  product: 'Product'
};

const ACTIVE_STAGES = ['incoming', 'triaged', 'in_progress', 'in_review'];

function roundOne(value) {
  return Math.round(value * 10) / 10;
}

function median(values) {
  if (!values.length) {
    return 0;
  }
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1] + sorted[mid]) / 2;
  }
  return sorted[mid];
}

function isTicketBreached(ticket, nowMs) {
  if (!ticket.slaDueAt) {
    return false;
  }
  const dueMs = new Date(ticket.slaDueAt).getTime();
  if (ticket.resolvedAt) {
    return new Date(ticket.resolvedAt).getTime() > dueMs;
  }
  if (ticket.status === 'closed' || ticket.status === 'resolved') {
    return false;
  }
  return nowMs > dueMs;
}

export function computeAnalytics(tickets = [], options = {}) {
  const days = Math.min(90, Math.max(1, Number(options.days) || 14));
  const now = options.now ? new Date(options.now) : new Date();
  const nowMs = now.getTime();

  const openTickets = tickets.filter((t) => t.status !== 'resolved' && t.status !== 'closed');
  const criticalOpenCount = openTickets.filter((t) => t.priorityTier === 'critical').length;
  const breachedCount = tickets.filter((t) => isTicketBreached(t, nowMs)).length;
  const slaComplianceRate = tickets.length
    ? roundOne(((tickets.length - breachedCount) / tickets.length) * 100)
    : 100;

  const resolutionHoursList = [];
  const resolvedByDate = new Map();

  for (const ticket of tickets) {
    if (ticket.resolvedAt && ticket.createdAt) {
      const resolvedMs = new Date(ticket.resolvedAt).getTime();
      const createdMs = new Date(ticket.createdAt).getTime();
      if (resolvedMs >= createdMs) {
        const hours = (resolvedMs - createdMs) / 3600000;
        resolutionHoursList.push(hours);
        const dayKey = new Date(resolvedMs).toISOString().slice(0, 10);
        if (!resolvedByDate.has(dayKey)) {
          resolvedByDate.set(dayKey, []);
        }
        resolvedByDate.get(dayKey).push(hours);
      }
    }
  }

  const avgResolutionHours = resolutionHoursList.length
    ? roundOne(resolutionHoursList.reduce((sum, h) => sum + h, 0) / resolutionHoursList.length)
    : 0;
  const medianResolutionHours = resolutionHoursList.length
    ? roundOne(median(resolutionHoursList))
    : 0;

  const resolutionTrend = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const bucketDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - offset));
    const dateKey = bucketDate.toISOString().slice(0, 10);
    const label = bucketDate.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC'
    });
    const list = resolvedByDate.get(dateKey) || [];
    const avg = list.length ? roundOne(list.reduce((sum, v) => sum + v, 0) / list.length) : 0;
    const med = list.length ? roundOne(median(list)) : 0;
    resolutionTrend.push({
      date: dateKey,
      label,
      resolvedCount: list.length,
      avgHours: avg,
      medianHours: med
    });
  }

  const stageAccumulator = {};
  for (const stage of ACTIVE_STAGES) {
    stageAccumulator[stage] = { activeCount: 0, breachedCount: 0, dwellHours: [] };
  }

  for (const ticket of tickets) {
    const durations = ticket.stageDurationsMs || {};
    for (const stage of ACTIVE_STAGES) {
      const completedMs = Number(durations[stage] || 0);
      if (completedMs > 0) {
        stageAccumulator[stage].dwellHours.push(completedMs / 3600000);
      }
    }
    if (ACTIVE_STAGES.includes(ticket.status)) {
      const bucket = stageAccumulator[ticket.status];
      bucket.activeCount += 1;
      if (isTicketBreached(ticket, nowMs)) {
        bucket.breachedCount += 1;
      }
      if (ticket.stageEnteredAt) {
        const currentDwellMs = Math.max(0, nowMs - new Date(ticket.stageEnteredAt).getTime());
        bucket.dwellHours.push(currentDwellMs / 3600000);
      }
    }
  }

  let maxDwell = 0;
  const bottlenecks = ACTIVE_STAGES.map((stage) => {
    const entry = stageAccumulator[stage];
    const avgDwellHours = entry.dwellHours.length
      ? roundOne(entry.dwellHours.reduce((sum, h) => sum + h, 0) / entry.dwellHours.length)
      : 0;
    if (avgDwellHours > maxDwell) {
      maxDwell = avgDwellHours;
    }
    return {
      stage,
      label: STAGE_LABELS[stage],
      activeCount: entry.activeCount,
      breachedCount: entry.breachedCount,
      avgDwellHours,
      isBottleneck: false
    };
  });

  if (maxDwell > 0) {
    const topStage = bottlenecks.find((b) => b.avgDwellHours === maxDwell);
    if (topStage) {
      topStage.isBottleneck = true;
    }
  }

  const categoryMap = new Map();
  for (const ticket of tickets) {
    const cat = ticket.category || 'product';
    if (!categoryMap.has(cat)) {
      categoryMap.set(cat, {
        category: cat,
        label: CATEGORY_LABELS[cat] || cat,
        totalCount: 0,
        openCount: 0,
        breachedCount: 0,
        scoreSum: 0,
        resolutionHours: []
      });
    }
    const item = categoryMap.get(cat);
    item.totalCount += 1;
    item.scoreSum += Number(ticket.priorityScore || 0);
    if (ticket.status !== 'resolved' && ticket.status !== 'closed') {
      item.openCount += 1;
    }
    if (isTicketBreached(ticket, nowMs)) {
      item.breachedCount += 1;
    }
    if (ticket.resolvedAt && ticket.createdAt) {
      const hours = (new Date(ticket.resolvedAt).getTime() - new Date(ticket.createdAt).getTime()) / 3600000;
      if (hours >= 0) {
        item.resolutionHours.push(hours);
      }
    }
  }

  const categoryTrends = Array.from(categoryMap.values())
    .map((entry) => ({
      category: entry.category,
      label: entry.label,
      totalCount: entry.totalCount,
      openCount: entry.openCount,
      breachRate: entry.totalCount ? roundOne((entry.breachedCount / entry.totalCount) * 100) : 0,
      avgScore: entry.totalCount ? roundOne(entry.scoreSum / entry.totalCount) : 0,
      avgResolutionHours: entry.resolutionHours.length
        ? roundOne(entry.resolutionHours.reduce((sum, h) => sum + h, 0) / entry.resolutionHours.length)
        : 0
    }))
    .sort((a, b) => b.totalCount - a.totalCount);

  return {
    overview: {
      totalTickets: tickets.length,
      openCount: openTickets.length,
      criticalOpenCount,
      breachedCount,
      slaComplianceRate,
      avgResolutionHours,
      medianResolutionHours
    },
    resolutionTrend,
    bottlenecks,
    categoryTrends
  };
}
