import mongoose from 'mongoose';

const breakdownItemSchema = new mongoose.Schema(
  {
    factor: { type: String, required: true },
    value: { type: String, required: true },
    points: { type: Number, required: true }
  },
  { _id: false }
);

const historyItemSchema = new mongoose.Schema(
  {
    actor: { type: String, required: true },
    role: { type: String, required: true },
    action: { type: String, required: true },
    fromStatus: { type: String, default: '' },
    toStatus: { type: String, default: '' },
    note: { type: String, default: '' },
    at: { type: Date, default: Date.now }
  },
  { _id: false }
);

const ticketSchema = new mongoose.Schema(
  {
    ticketKey: { type: String, required: true, unique: true },
    title: { type: String, required: true, trim: true, maxlength: 180 },
    description: { type: String, default: '', maxlength: 4000 },
    category: {
      type: String,
      enum: ['infrastructure', 'security', 'data_pipeline', 'billing', 'product', 'access'],
      default: 'product'
    },
    severity: {
      type: String,
      enum: ['outage', 'degraded', 'bug', 'request'],
      default: 'bug'
    },
    impact: {
      type: String,
      enum: ['organization', 'department', 'team', 'single_user'],
      default: 'team'
    },
    status: {
      type: String,
      enum: ['incoming', 'triaged', 'in_progress', 'in_review', 'resolved', 'closed'],
      default: 'incoming'
    },
    priorityScore: { type: Number, default: 0, index: true },
    priorityTier: {
      type: String,
      enum: ['critical', 'high', 'medium', 'low'],
      default: 'low',
      index: true
    },
    priorityOverride: { type: Boolean, default: false },
    scoreBreakdown: { type: [breakdownItemSchema], default: [] },
    slaHours: { type: Number, default: 24 },
    slaDueAt: { type: Date, required: true, index: true },
    reporter: { type: String, default: 'Operations Intake' },
    assignee: { type: String, default: 'Unassigned' },
    tags: { type: [String], default: [] },
    stageEnteredAt: { type: Date, default: Date.now },
    stageDurationsMs: {
      incoming: { type: Number, default: 0 },
      triaged: { type: Number, default: 0 },
      in_progress: { type: Number, default: 0 },
      in_review: { type: Number, default: 0 }
    },
    resolvedAt: { type: Date, default: null },
    closedAt: { type: Date, default: null },
    history: { type: [historyItemSchema], default: [] }
  },
  { timestamps: true }
);

ticketSchema.index({ status: 1, priorityScore: -1 });
ticketSchema.index({ category: 1, createdAt: -1 });

export default mongoose.model('Ticket', ticketSchema);
