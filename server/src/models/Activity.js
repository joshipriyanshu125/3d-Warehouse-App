import mongoose from 'mongoose';
import { schemaOptions } from './options.js';

const activitySchema = new mongoose.Schema(
  {
    siteId: { type: mongoose.Schema.Types.ObjectId, ref: 'Site', required: true, index: true },
    type: {
      type: String,
      enum: ['truck', 'forklift', 'shipment', 'dock', 'inventory', 'system'],
      default: 'system',
    },
    title: { type: String, required: true },
    message: { type: String, default: '' },
    entityType: { type: String, default: null },
    entityId: { type: String, default: null },
  },
  schemaOptions
);

export const Activity = mongoose.model('Activity', activitySchema);
