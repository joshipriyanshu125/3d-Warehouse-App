
import mongoose from 'mongoose';
import { schemaOptions } from './options.js';

const forkliftSchema = new mongoose.Schema(
  {
    siteId: { type: mongoose.Schema.Types.ObjectId, ref: 'Site', required: true, index: true },
    code: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    operator: { type: String, default: 'Unassigned' },
    status: {
      type: String,
      enum: ['idle', 'loading', 'unloading', 'moving', 'charging', 'maintenance'],
      default: 'idle',
      index: true,
    },
    battery: { type: Number, default: 100, min: 0, max: 100 },
    speed: { type: Number, default: 0 },
    movesToday: { type: Number, default: 0 },
    assignedTruckId: { type: mongoose.Schema.Types.ObjectId, ref: 'Truck', default: null },
    dockId: { type: mongoose.Schema.Types.ObjectId, ref: 'Dock', default: null },
    position: {
      x: { type: Number, default: 0 },
      z: { type: Number, default: 0 },
    },
  },
  schemaOptions
);

forkliftSchema.index({ siteId: 1, code: 1 }, { unique: true });

export const Forklift = mongoose.model('Forklift', forkliftSchema);
