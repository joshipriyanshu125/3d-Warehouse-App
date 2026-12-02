import mongoose from 'mongoose';
import { schemaOptions } from './options.js';

const truckSchema = new mongoose.Schema(
  {
    siteId: { type: mongoose.Schema.Types.ObjectId, ref: 'Site', required: true, index: true },
    code: { type: String, required: true, trim: true },
    carrier: { type: String, required: true, trim: true },
    carrierColor: { type: String, default: '#2563EB' },
    type: { type: String, enum: ['inbound', 'outbound'], required: true },
    status: {
      type: String,
      enum: ['scheduled', 'en_route', 'on_site', 'docking', 'loading', 'unloading', 'departed', 'delayed'],
      default: 'scheduled',
      index: true,
    },
    progress: { type: Number, default: 0, min: 0, max: 100 },
    etaMinutes: { type: Number, default: 0 },
    dockId: { type: mongoose.Schema.Types.ObjectId, ref: 'Dock', default: null },
    shipmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shipment', default: null },
    driver: { type: String, default: '' },
    origin: { type: String, default: '' },
    destination: { type: String, default: '' },
    plate: { type: String, default: '' },
    trailer: { type: String, default: '' },
    notes: { type: String, default: '' },
  },
  schemaOptions
);

truckSchema.index({ siteId: 1, code: 1 }, { unique: true });

export const Truck = mongoose.model('Truck', truckSchema);
