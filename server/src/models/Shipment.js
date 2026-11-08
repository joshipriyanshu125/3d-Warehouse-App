import mongoose from 'mongoose';
import { schemaOptions } from './options.js';

const stageSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    label: { type: String, required: true },
    status: {
      type: String,
      enum: ['done', 'active', 'upcoming', 'late'],
      default: 'upcoming',
    },
    at: { type: Date, default: null },
    eta: { type: Date, default: null },
  },
  { _id: false }
);

const lineSchema = new mongoose.Schema(
  {
    sku: { type: String, required: true },
    name: { type: String, required: true },
    qty: { type: Number, default: 1 },
  },
  { _id: false }
);

const shipmentSchema = new mongoose.Schema(
  {
    siteId: { type: mongoose.Schema.Types.ObjectId, ref: 'Site', required: true, index: true },
    code: { type: String, required: true, trim: true },
    customer: { type: String, required: true, trim: true },
    origin: { type: String, required: true },
    destination: { type: String, required: true },
    carrier: { type: String, required: true },
    truckId: { type: mongoose.Schema.Types.ObjectId, ref: 'Truck', default: null },
    status: {
      type: String,
      enum: ['confirmed', 'picked', 'loading', 'in_transit', 'delivered', 'delayed'],
      default: 'confirmed',
      index: true,
    },
    progress: { type: Number, default: 0, min: 0, max: 100 },
    priority: { type: String, enum: ['standard', 'high', 'critical'], default: 'standard' },
    value: { type: Number, default: 0 },
    eta: { type: Date, default: null },
    deliveredAt: { type: Date, default: null },
    onTime: { type: Boolean, default: null },
    stages: { type: [stageSchema], default: [] },
    lines: { type: [lineSchema], default: [] },
  },
  schemaOptions
);

shipmentSchema.index({ siteId: 1, code: 1 }, { unique: true });

export const Shipment = mongoose.model('Shipment', shipmentSchema);
