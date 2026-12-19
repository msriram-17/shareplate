import mongoose from 'mongoose';
import {
  DIETARY_TAGS,
  ESTIMATED_KG_PER_SERVING,
  FOOD_CATEGORIES,
  LISTING_STATUSES,
  QUANTITY_UNITS,
} from '../config/constants.js';

const foodListingSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    category: {
      type: String,
      enum: FOOD_CATEGORIES,
      required: [true, 'Category is required'],
      index: true,
    },
    dietaryTags: {
      type: [{ type: String, enum: DIETARY_TAGS }],
      default: [],
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [0.5, 'Quantity must be at least 0.5'],
      max: [1000, 'Quantity seems unusually large'],
    },
    unit: {
      type: String,
      enum: QUANTITY_UNITS,
      default: 'servings',
    },
    totalServings: {
      type: Number,
      required: [true, 'Total servings is required'],
      min: [1, 'Total servings must be at least 1'],
      max: [500, 'Total servings cannot exceed 500'],
    },
    availableServings: {
      type: Number,
      required: true,
      min: [0, 'Available servings cannot be negative'],
    },
    estimatedWeightKg: {
      type: Number,
      min: [0.1, 'Estimated weight must be positive'],
      default() {
        return Number((this.totalServings * ESTIMATED_KG_PER_SERVING).toFixed(2));
      },
    },
    pickupAddress: {
      type: String,
      required: [true, 'Pickup address is required'],
      trim: true,
      maxlength: [200, 'Pickup address cannot exceed 200 characters'],
    },
    neighborhood: {
      type: String,
      required: [true, 'Neighborhood is required'],
      trim: true,
      maxlength: [80, 'Neighborhood cannot exceed 80 characters'],
      index: true,
    },
    pickupInstructions: {
      type: String,
      trim: true,
      maxlength: [300, 'Pickup instructions cannot exceed 300 characters'],
      default: '',
    },
    pickupWindowStart: {
      type: Date,
      required: [true, 'Pickup window start is required'],
    },
    pickupWindowEnd: {
      type: Date,
      required: [true, 'Pickup window end is required'],
    },
    expiresAt: {
      type: Date,
      required: [true, 'Expiry timestamp is required'],
      index: true,
    },
    imageUrl: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: LISTING_STATUSES,
      default: 'available',
      index: true,
    },
    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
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

foodListingSchema.index({ title: 'text', description: 'text', neighborhood: 'text' });
foodListingSchema.index({ status: 1, expiresAt: 1 });
foodListingSchema.index({ donor: 1, createdAt: -1 });

export const FoodListing = mongoose.model('FoodListing', foodListingSchema);
