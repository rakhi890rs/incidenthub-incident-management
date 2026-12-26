import mongoose from 'mongoose';
import { STATUS, UPDATE_TYPES } from '../config/constants.js';

const { ObjectId } = mongoose.Schema.Types;
const statuses = Object.values(STATUS);

const incidentUpdateSchema = new mongoose.Schema(
  {
    incident: { type: ObjectId, ref: 'Incident', required: true },
    type: { type: String, enum: Object.values(UPDATE_TYPES), required: true },
    message: { type: String, required: true, trim: true, maxlength: 2500 },
    previousStatus: { type: String, enum: statuses },
    newStatus: { type: String, enum: statuses },
    performedBy: { type: ObjectId, ref: 'User', required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

incidentUpdateSchema.index({ incident: 1, createdAt: 1 });

// The timeline is append-only. There are no edit or delete routes, and these
// hooks also stop our own code from changing history by accident.
function rejectChange() {
  throw new Error('Timeline entries cannot be changed or deleted');
}

incidentUpdateSchema.pre(
  ['updateOne', 'updateMany', 'findOneAndUpdate', 'replaceOne', 'findOneAndReplace'],
  rejectChange,
);
incidentUpdateSchema.pre(['deleteOne', 'deleteMany', 'findOneAndDelete'], rejectChange);
incidentUpdateSchema.pre('save', function onlyAllowNew() {
  if (!this.isNew) rejectChange();
});

export const IncidentUpdate = mongoose.model('IncidentUpdate', incidentUpdateSchema);
