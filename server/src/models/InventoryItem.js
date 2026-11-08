import mongoose from 'mongoose';
import { schemaOptions } from './options.js';

const inventorySchema = new mongoose.Schema(
  {
    siteId: { type: mongoose.Schema.Types.ObjectId, ref: 'Site', required: true, index: true },
    sku: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true, index: true },
    quantity: { type: Number, required: true, default: 0 },
    pallets: { type: Number, required: true, default: 0 },
    unitsPerPallet: { type: Number, default: 30 },
    location: { type: String, required: true, trim: true },
    reorderPoint: { type: Number, default: 0 },
    lastCountedAt: { type: Date, default: Date.now },
  },
  schemaOptions
);

inventorySchema.index({ siteId: 1, sku: 1 }, { unique: true });

inventorySchema.virtual('lowStock').get(function lowStock() {
  return this.quantity <= this.reorderPoint;
});

inventorySchema.virtual('fillPercent').get(function fillPercent() {
  if (!this.reorderPoint) return 100;
  return Math.min(100, Math.round((this.quantity / (this.reorderPoint * 2)) * 100));
});

export const InventoryItem = mongoose.model('InventoryItem', inventorySchema);
