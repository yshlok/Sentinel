import mongoose from 'mongoose';

const ruleConfigSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, default: 'default' },
    severity: { type: mongoose.Schema.Types.Mixed, required: true },
    impact: { type: mongoose.Schema.Types.Mixed, required: true },
    category: { type: mongoose.Schema.Types.Mixed, required: true },
    slaTargetsHours: { type: mongoose.Schema.Types.Mixed, required: true },
    tierThresholds: { type: mongoose.Schema.Types.Mixed, required: true }
  },
  { timestamps: true }
);

export default mongoose.model('RuleConfig', ruleConfigSchema);
