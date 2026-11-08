import mongoose from 'mongoose';
import { schemaOptions } from './options.js';

const notificationSchema = new mongoose.Schema(
  {
    siteId: { type: mongoose.Schema.Types.ObjectId, ref: 'Site', default: null, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    type: {
      type: String,
      enum: ['info', 'success', 'warning', 'critical'],
      default: 'info',
    },
    title: { type: String, required: true },
    message: { type: String, default: '' },
    read: { type: Boolean, default: false, index: true },
    link: { type: String, default: null },
  },
  schemaOptions
);

export const Notification = mongoose.model('Notification', notificationSchema);
