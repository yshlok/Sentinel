import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Ticket from '../models/Ticket.js';
import RuleConfig from '../models/RuleConfig.js';
import { calculatePriorityScore, DEFAULT_RULE_WEIGHTS } from '../services/scoringService.js';

function hoursAgo(now, hours) {
  return new Date(now.getTime() - hours * 3600000);
}

export async function seedDatabase(force = false) {
  const userCount = await User.countDocuments();
  const ticketCount = await Ticket.countDocuments();

  if (!force && userCount > 0 && ticketCount > 0) {
    return { seeded: false };
  }

  if (force) {
    await Promise.all([
      User.deleteMany({}),
      Ticket.deleteMany({}),
      RuleConfig.deleteMany({})
    ]);
  }

  if (userCount === 0 || force) {
    const passwordHash = await bcrypt.hash('sentinel123', 10);
    await User.create([
      {
        name: 'Riya Patel',
        email: 'ops@sentinel.dev',
        passwordHash,
        role: 'ops',
        team: 'operations'
      },
      {
        name: 'Marcus Chen',
        email: 'tech@sentinel.dev',
        passwordHash,
        role: 'tech',
        team: 'engineering'
      },
      {
        name: 'Elena Vance',
        email: 'lead@sentinel.dev',
        passwordHash,
        role: 'lead',
        team: 'leadership'
      }
    ]);
  }

  const ruleCount = await RuleConfig.countDocuments({ key: 'default' });
  if (ruleCount === 0) {
    await RuleConfig.create({ key: 'default', ...DEFAULT_RULE_WEIGHTS });
  }

  if (ticketCount === 0 || force) {
    const now = new Date();
    const samples = [
      {
        ticketKey: 'SEN-101',
        title: 'EU checkout webhooks timing out at edge gateway',
        description: 'Merchant settlement callbacks fail with 504 after TLS handshake under peak batch load.',
        category: 'billing',
        severity: 'outage',
        impact: 'organization',
        status: 'in_progress',
        reporter: 'Riya Patel',
        assignee: 'Marcus Chen',
        tags: ['payments', 'gateway', 'eu-west'],
        createdHoursAgo: 4.5,
        stageEnteredHoursAgo: 2.1,
        stageDurationsMs: { incoming: 2400000, triaged: 6200000 }
      },
      {
        ticketKey: 'SEN-102',
        title: 'SSO SAML token replay warning on secondary identity pool',
        description: 'Audit logs show duplicate assertion IDs when failover region handles session refresh.',
        category: 'security',
        severity: 'degraded',
        impact: 'organization',
        status: 'triaged',
        reporter: 'Elena Vance',
        assignee: 'Marcus Chen',
        tags: ['sso', 'auth', 'compliance'],
        createdHoursAgo: 9.5,
        stageEnteredHoursAgo: 5.2,
        stageDurationsMs: { incoming: 3600000 }
      },
      {
        ticketKey: 'SEN-103',
        title: 'Warehouse ETL sync stalled on partition 2026-12-27',
        description: 'Downstream reporting tables lag 6 hours behind transactional events.',
        category: 'data_pipeline',
        severity: 'degraded',
        impact: 'department',
        status: 'in_review',
        reporter: 'Riya Patel',
        assignee: 'Marcus Chen',
        tags: ['etl', 'warehouse'],
        createdHoursAgo: 13.0,
        stageEnteredHoursAgo: 1.5,
        stageDurationsMs: { incoming: 3200000, triaged: 11200000, in_progress: 26800000 }
      },
      {
        ticketKey: 'SEN-104',
        title: 'Read-replica CPU saturation during invoice PDF generation',
        description: 'Worker pool exhausts connection slots on replica-02 between 14:00 and 15:00 UTC.',
        category: 'infrastructure',
        severity: 'outage',
        impact: 'department',
        status: 'incoming',
        reporter: 'Ops Monitor',
        assignee: 'Unassigned',
        tags: ['postgres', 'workers'],
        createdHoursAgo: 1.8,
        stageEnteredHoursAgo: 1.8,
        stageDurationsMs: {}
      },
      {
        ticketKey: 'SEN-105',
        title: 'Contractor RBAC provisioning fails when department code contains hyphen',
        description: 'Onboarding script rejects valid org unit strings during Okta group sync.',
        category: 'access',
        severity: 'bug',
        impact: 'team',
        status: 'incoming',
        reporter: 'Riya Patel',
        assignee: 'Unassigned',
        tags: ['rbac', 'onboarding'],
        createdHoursAgo: 6.0,
        stageEnteredHoursAgo: 6.0,
        stageDurationsMs: {}
      },
      {
        ticketKey: 'SEN-106',
        title: 'CSV export omits timezone offset in scheduled audit digest',
        description: 'Operations coordinators need explicit UTC timestamps in weekly compliance downloads.',
        category: 'product',
        severity: 'request',
        impact: 'department',
        status: 'triaged',
        reporter: 'Elena Vance',
        assignee: 'Unassigned',
        tags: ['exports', 'audit'],
        createdHoursAgo: 18.0,
        stageEnteredHoursAgo: 12.0,
        stageDurationsMs: { incoming: 5400000 }
      },
      {
        ticketKey: 'SEN-107',
        title: 'Redis session cluster failover spikes API p99 latency',
        description: 'Primary shard memory eviction triggered reconnect storm on API pods.',
        category: 'infrastructure',
        severity: 'degraded',
        impact: 'organization',
        status: 'in_progress',
        reporter: 'Marcus Chen',
        assignee: 'Marcus Chen',
        tags: ['redis', 'latency'],
        createdHoursAgo: 10.2,
        stageEnteredHoursAgo: 6.5,
        stageDurationsMs: { incoming: 2100000, triaged: 11200000 }
      },
      {
        ticketKey: 'SEN-108',
        title: 'Customer portal MFA recovery code returns 422 on mobile Safari',
        description: 'Whitespace trimmed only on blur causes valid 8-digit backup tokens to fail paste.',
        category: 'access',
        severity: 'bug',
        impact: 'department',
        status: 'in_review',
        reporter: 'Riya Patel',
        assignee: 'Marcus Chen',
        tags: ['mfa', 'mobile'],
        createdHoursAgo: 20.0,
        stageEnteredHoursAgo: 4.0,
        stageDurationsMs: { incoming: 3600000, triaged: 14400000, in_progress: 39600000 }
      },
      {
        ticketKey: 'SEN-109',
        title: 'Billing ledger reconciliation mismatch on prorated annual upgrades',
        description: 'Rounding difference of one cent pauses automated invoice close for mid-cycle upgrades.',
        category: 'billing',
        severity: 'bug',
        impact: 'team',
        status: 'resolved',
        reporter: 'Riya Patel',
        assignee: 'Marcus Chen',
        tags: ['billing', 'ledger'],
        createdHoursAgo: 42.0,
        resolvedHoursAgo: 31.0,
        stageDurationsMs: { incoming: 3600000, triaged: 7200000, in_progress: 21600000, in_review: 7200000 }
      },
      {
        ticketKey: 'SEN-110',
        title: 'Kubernetes ingress rate-limiter blocks legitimate webhook bursts',
        description: 'Enterprise sandbox imports exceed 120 req/min burst ceiling on shared ingress.',
        category: 'infrastructure',
        severity: 'degraded',
        impact: 'department',
        status: 'resolved',
        reporter: 'Riya Patel',
        assignee: 'Marcus Chen',
        tags: ['ingress', 'rate-limit'],
        createdHoursAgo: 68.0,
        resolvedHoursAgo: 58.5,
        stageDurationsMs: { incoming: 1800000, triaged: 7200000, in_progress: 18000000, in_review: 7200000 }
      },
      {
        ticketKey: 'SEN-111',
        title: 'ClickHouse rollup job drops null region rows in hourly summary',
        description: 'Aggregation filter excluded direct API traffic missing GeoIP metadata.',
        category: 'data_pipeline',
        severity: 'bug',
        impact: 'department',
        status: 'closed',
        reporter: 'Elena Vance',
        assignee: 'Marcus Chen',
        tags: ['analytics', 'rollup'],
        createdHoursAgo: 96.0,
        resolvedHoursAgo: 80.0,
        closedHoursAgo: 76.0,
        stageDurationsMs: { incoming: 3600000, triaged: 10800000, in_progress: 36000000, in_review: 7200000 }
      },
      {
        ticketKey: 'SEN-112',
        title: 'API key rotation webhook retries lack exponential backoff',
        description: 'Immediate retry loop floods partner endpoints during scheduled maintenance.',
        category: 'security',
        severity: 'bug',
        impact: 'team',
        status: 'resolved',
        reporter: 'Marcus Chen',
        assignee: 'Marcus Chen',
        tags: ['webhooks', 'keys'],
        createdHoursAgo: 120.0,
        resolvedHoursAgo: 104.0,
        stageDurationsMs: { incoming: 5400000, triaged: 12600000, in_progress: 32400000, in_review: 7200000 }
      },
      {
        ticketKey: 'SEN-113',
        title: 'Primary CDN edge cache purge delay in ap-south-1',
        description: 'Invalidation propagation took 22 minutes instead of the 90 second baseline.',
        category: 'infrastructure',
        severity: 'outage',
        impact: 'organization',
        status: 'closed',
        reporter: 'Riya Patel',
        assignee: 'Marcus Chen',
        tags: ['cdn', 'edge'],
        createdHoursAgo: 148.0,
        resolvedHoursAgo: 144.8,
        closedHoursAgo: 142.0,
        stageDurationsMs: { incoming: 900000, triaged: 1800000, in_progress: 7200000, in_review: 1620000 }
      },
      {
        ticketKey: 'SEN-114',
        title: 'Bulk ticket import skips custom tag normalization',
        description: 'Mixed-case labels create duplicate filter facets in operations triage view.',
        category: 'product',
        severity: 'request',
        impact: 'single_user',
        status: 'closed',
        reporter: 'Riya Patel',
        assignee: 'Marcus Chen',
        tags: ['import', 'tags'],
        createdHoursAgo: 192.0,
        resolvedHoursAgo: 170.0,
        closedHoursAgo: 166.0,
        stageDurationsMs: { incoming: 7200000, triaged: 18000000, in_progress: 46800000, in_review: 7200000 }
      },
      {
        ticketKey: 'SEN-115',
        title: 'Service account audit export stalls beyond 25k log rows',
        description: 'Cursor pagination reset to page one when filter query contained colon.',
        category: 'data_pipeline',
        severity: 'degraded',
        impact: 'team',
        status: 'resolved',
        reporter: 'Elena Vance',
        assignee: 'Marcus Chen',
        tags: ['audit', 'pagination'],
        createdHoursAgo: 216.0,
        resolvedHoursAgo: 201.5,
        stageDurationsMs: { incoming: 3600000, triaged: 14400000, in_progress: 28800000, in_review: 5400000 }
      },
      {
        ticketKey: 'SEN-116',
        title: 'Automated tax exemption certificate upload returns 413 over 2MB',
        description: 'Reverse proxy body limit blocks multi-page PDF compliance forms.',
        category: 'billing',
        severity: 'bug',
        impact: 'team',
        status: 'closed',
        reporter: 'Riya Patel',
        assignee: 'Marcus Chen',
        tags: ['uploads', 'tax'],
        createdHoursAgo: 264.0,
        resolvedHoursAgo: 248.0,
        closedHoursAgo: 244.0,
        stageDurationsMs: { incoming: 3600000, triaged: 10800000, in_progress: 36000000, in_review: 7200000 }
      },
      {
        ticketKey: 'SEN-117',
        title: 'Hardware key WebAuthn prompt skipped on Firefox ESR workstations',
        description: 'Fallback prompt renders legacy PIN field instead of security key challenge.',
        category: 'access',
        severity: 'degraded',
        impact: 'department',
        status: 'in_progress',
        reporter: 'Riya Patel',
        assignee: 'Marcus Chen',
        tags: ['webauthn', 'security'],
        createdHoursAgo: 14.5,
        stageEnteredHoursAgo: 8.2,
        stageDurationsMs: { incoming: 3600000, triaged: 19000000 }
      },
      {
        ticketKey: 'SEN-118',
        title: 'Alert digest Slack bridge duplicates recovery messages',
        description: 'Idempotency key expired before secondary worker acknowledged webhook.',
        category: 'product',
        severity: 'bug',
        impact: 'team',
        status: 'triaged',
        reporter: 'Ops Monitor',
        assignee: 'Unassigned',
        tags: ['notifications', 'slack'],
        createdHoursAgo: 26.0,
        stageEnteredHoursAgo: 19.0,
        stageDurationsMs: { incoming: 25200000 }
      }
    ];

    const docs = samples.map((item) => {
      const createdAt = hoursAgo(now, item.createdHoursAgo);
      const resolvedAt = item.resolvedHoursAgo ? hoursAgo(now, item.resolvedHoursAgo) : null;
      const closedAt = item.closedHoursAgo ? hoursAgo(now, item.closedHoursAgo) : null;
      const evalTime = resolvedAt || now;
      const scoring = calculatePriorityScore(
        {
          category: item.category,
          severity: item.severity,
          impact: item.impact,
          createdAt
        },
        DEFAULT_RULE_WEIGHTS,
        evalTime
      );

      const slaDueAt = new Date(createdAt.getTime() + scoring.slaHours * 3600000);
      const stageEnteredAt = item.stageEnteredHoursAgo
        ? hoursAgo(now, item.stageEnteredHoursAgo)
        : closedAt || resolvedAt || createdAt;

      const history = [
        {
          actor: item.reporter,
          role: 'ops',
          action: 'created',
          fromStatus: '',
          toStatus: 'incoming',
          note: `Scored ${scoring.score} (${scoring.priorityTier})`,
          at: createdAt
        }
      ];

      if (item.status !== 'incoming') {
        history.push({
          actor: 'Riya Patel',
          role: 'ops',
          action: 'transition',
          fromStatus: 'incoming',
          toStatus: item.status === 'closed' ? 'resolved' : item.status,
          note: 'Triaged and routed to engineering queue',
          at: stageEnteredAt
        });
      }

      return {
        ticketKey: item.ticketKey,
        title: item.title,
        description: item.description,
        category: item.category,
        severity: item.severity,
        impact: item.impact,
        status: item.status,
        priorityScore: scoring.score,
        priorityTier: scoring.priorityTier,
        scoreBreakdown: scoring.breakdown,
        slaHours: scoring.slaHours,
        slaDueAt,
        reporter: item.reporter,
        assignee: item.assignee,
        tags: item.tags,
        stageEnteredAt,
        stageDurationsMs: {
          incoming: item.stageDurationsMs.incoming || 0,
          triaged: item.stageDurationsMs.triaged || 0,
          in_progress: item.stageDurationsMs.in_progress || 0,
          in_review: item.stageDurationsMs.in_review || 0
        },
        resolvedAt,
        closedAt,
        history,
        createdAt,
        updatedAt: closedAt || resolvedAt || stageEnteredAt
      };
    });

    await Ticket.insertMany(docs);
  }

  return { seeded: true };
}
