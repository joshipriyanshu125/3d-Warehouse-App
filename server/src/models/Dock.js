
import mongoose from 'mongoose';
import { schemaOptions } from './options.js';

const dockSchema = new mongoose.Schema(
  {
    siteId: { type: mongoose.Schema.Types.ObjectId, ref: 'Site', required: true, index: true },
    code: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['available', 'reserved', 'loading', 'unloading', 'maintenance'],
      default: 'available',
      index: true,
    },
    truckId: { type: mongoose.Schema.Types.ObjectId, ref: 'Truck', default: null },
    shipmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shipment', default: null },
  },
  schemaOptions
);

dockSchema.index({ siteId: 1, code: 1 }, { unique: true });

export const Dock = mongoose.model('Dock', dockSchema);
