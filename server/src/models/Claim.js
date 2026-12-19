import mongoose from 'mongoose';
import { CLAIM_STATUSES } from '../config/constants.js';

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, enum: CLAIM_STATUSES, required: true },
    changedAt: { type: Date, default: Date.now },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    note: { type: String, trim: true, maxlength: 200, default: '' },
  },
  { _id: false }
);

const claimSchema = new mongoose.Schema(
  {
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FoodListing',
      required: true,
      index: true,
    },
    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    servingsClaimed: {
      type: Number,
      required: true,
      min: [1, 'Must claim at least 1 serving'],
    },
    estimatedWeightKg: {
      type: Number,
      required: true,
      min: [0, 'Estimated weight cannot be negative'],
    },
    pickupNote: {
      type: String,
      trim: true,
      maxlength: [300, 'Pickup note cannot exceed 300 characters'],
      default: '',
    },
    pickupEta: {
      type: Date,
      default: null,
    },
    pickupCode: {
      type: String,
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: CLAIM_STATUSES,
      default: 'pending',
      index: true,
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
    cancelledReason: {
      type: String,
      trim: true,
      maxlength: 200,
      default: '',
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

claimSchema.index({ recipient: 1, createdAt: -1 });
claimSchema.index({ donor: 1, status: 1, createdAt: -1 });

export const Claim = mongoose.model('Claim', claimSchema);
