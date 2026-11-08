import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { schemaOptions } from './options.js';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ['admin', 'manager', 'operator'],
      default: 'operator',
    },
    title: { type: String, default: 'Warehouse Operator', trim: true },
    avatarColor: { type: String, default: '#2563EB' },
    refreshTokenHash: { type: String, select: false },
    lastLoginAt: Date,
  },
  schemaOptions
);

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.passwordHash);
};

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    role: this.role,
    title: this.title,
    avatarColor: this.avatarColor,
    createdAt: this.createdAt,
    lastLoginAt: this.lastLoginAt,
  };
};

export const User = mongoose.model('User', userSchema);
