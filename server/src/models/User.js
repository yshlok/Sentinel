import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['ops', 'tech', 'lead'], default: 'ops' },
    team: { type: String, enum: ['operations', 'engineering', 'leadership'], default: 'operations' }
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);
