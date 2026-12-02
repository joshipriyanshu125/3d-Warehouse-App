import mongoose from 'mongoose';
import { schemaOptions } from './options.js';

const statsSchema = new mongoose.Schema(
  {
    otd30d: { type: Number, default: 95 },
    otdDelta: { type: Number, default: 0 },
    onTimeDeliveries: { type: Number, default: 0 },
    totalDeliveries: { type: Number, default: 0 },
    stockTrend: { type: [Number], default: [] },
    truckTrend: { type: [Number], default: [] },
    otdTrend: { type: [Number], default: [] },
    capacityTrend: { type: [Number], default: [] },
  },
  { _id: false }
);

const siteSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    city: { type: String, required: true },
    region: { type: String, required: true },
    address: { type: String, required: true },
    accent: { type: String, default: '#2563EB' },
    capacityPallets: { type: Number, required: true, default: 1200 },
    usedPallets: { type: Number, required: true, default: 0 },
    dockCount: { type: Number, default: 4 },
    forkliftCount: { type: Number, default: 2 },
    status: {
      type: String,
      enum: ['active', 'maintenance', 'paused'],
      default: 'active',
    },
    timezone: { type: String, default: 'America/Los_Angeles' },
    scene: {
      variant: {
        type: String,
        enum: ['hub', 'dc', 'depot', 'cold', 'crossdock', 'robotics'],
        default: 'hub',
      },
      rotation: { type: Number, default: 0 },
    },
    stats: { type: statsSchema, default: () => ({}) },
  },
  schemaOptions
);

siteSchema.virtual('capacityPercent').get(function capacityPercent() {
  if (!this.capacityPallets) return 0;
  return Math.round((this.usedPallets / this.capacityPallets) * 1000) / 10;
});

export const Site = mongoose.model('Site', siteSchema);
