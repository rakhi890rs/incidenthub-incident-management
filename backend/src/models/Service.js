import mongoose from 'mongoose';
import { HEALTH_STATUSES } from '../config/constants.js';

const serviceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, required: true, trim: true, maxlength: 500 },
    healthStatus: { type: String, enum: HEALTH_STATUSES, default: 'Healthy' },
  },
  { timestamps: true },
);

// Strength 2 ignores letter case, so "Payments API" and "payments api" clash.
serviceSchema.index({ name: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });

export const Service = mongoose.model('Service', serviceSchema);
