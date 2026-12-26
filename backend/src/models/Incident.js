import mongoose from 'mongoose';
import { SEVERITIES, STATUS } from '../config/constants.js';

const { ObjectId } = mongoose.Schema.Types;

function isResolved() {
  return this.status === STATUS.RESOLVED;
}

const incidentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 3000 },
    service: { type: ObjectId, ref: 'Service', required: true },
    severity: { type: String, enum: SEVERITIES, required: true },
    status: { type: String, enum: Object.values(STATUS), default: STATUS.OPEN },
    assignedTo: { type: ObjectId, ref: 'User', default: null },
    createdBy: { type: ObjectId, ref: 'User', required: true },
    // The service layer checks these first and gives a friendly message.
    // Repeating the rule here protects the data if other code forgets to.
    rootCause: { type: String, trim: true, maxlength: 2000, required: isResolved },
    resolutionDetails: { type: String, trim: true, maxlength: 2000, required: isResolved },
    resolvedAt: { type: Date, default: null, required: isResolved },
  },
  { timestamps: true },
);

incidentSchema.index({ status: 1, severity: 1 });
incidentSchema.index({ service: 1, status: 1, resolvedAt: -1 });
incidentSchema.index({ assignedTo: 1, status: 1 });
incidentSchema.index({ createdAt: -1 });

export const Incident = mongoose.model('Incident', incidentSchema);
