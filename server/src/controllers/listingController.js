import { ESTIMATED_KG_PER_SERVING } from '../config/constants.js';
import { Claim } from '../models/Claim.js';
import { FoodListing } from '../models/FoodListing.js';
import { syncExpiredListings } from '../services/expiryService.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export const listListings = asyncHandler(async (req, res) => {
  await syncExpiredListings();

  const { search, category, dietary, neighborhood, status, expiringSoon, mine, sort, page, limit } =
    req.query;

  const filter = {};

  if (mine) {
    if (!req.user) {
      throw new AppError('Authentication required to view your listings', 401, 'UNAUTHORIZED');
    }
    filter.donor = req.user._id;
  }

  if (status && status !== 'all') {
    filter.status = status;
  }

  if (category) {
    filter.category = category;
  }

  if (dietary) {
    filter.dietaryTags = dietary;
  }

  if (neighborhood) {
    filter.neighborhood = new RegExp(escapeRegex(neighborhood), 'i');
  }

  if (expiringSoon) {
    const now = new Date();
    const inSixHours = new Date(now.getTime() + 6 * 60 * 60 * 1000);
    filter.expiresAt = { $gt: now, $lte: inSixHours };
    filter.status = 'available';
  }

  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: rx }, { description: rx }, { neighborhood: rx }, { category: rx }];
  }

  const sortMap = {
    newest: { createdAt: -1 },
    expiring_soon: { expiresAt: 1 },
    most_servings: { availableServings: -1, expiresAt: 1 },
  };
  const sortOrder = sortMap[sort] || sortMap.expiring_soon;
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    FoodListing.find(filter)
      .sort(sortOrder)
      .skip(skip)
      .limit(limit)
      .populate('donor', 'name organization neighborhood'),
    FoodListing.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      items: items.map((doc) => doc.toJSON()),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    },
  });
});

export const getListingById = asyncHandler(async (req, res) => {
  await syncExpiredListings();

  const listing = await FoodListing.findById(req.params.id).populate(
    'donor',
    'name organization neighborhood phone'
  );

  if (!listing) {
    throw new AppError('Food listing not found', 404, 'LISTING_NOT_FOUND');
  }

  const activeClaimsCount = await Claim.countDocuments({
    listing: listing._id,
    status: { $in: ['pending', 'confirmed'] },
  });

  res.status(200).json({
    success: true,
    data: {
      listing: listing.toJSON(),
      activeClaimsCount,
    },
  });
});

export const createListing = asyncHandler(async (req, res) => {
  const payload = req.body;
  const estimatedWeightKg =
    payload.estimatedWeightKg ?? Number((payload.totalServings * ESTIMATED_KG_PER_SERVING).toFixed(2));

  const listing = await FoodListing.create({
    ...payload,
    availableServings: payload.totalServings,
    estimatedWeightKg,
    pickupWindowStart: new Date(payload.pickupWindowStart),
    pickupWindowEnd: new Date(payload.pickupWindowEnd),
    expiresAt: new Date(payload.expiresAt),
    status: 'available',
    donor: req.user._id,
  });

  await listing.populate('donor', 'name organization neighborhood');

  res.status(201).json({
    success: true,
    data: {
      listing: listing.toJSON(),
    },
  });
});

export const updateListing = asyncHandler(async (req, res) => {
  const listing = await FoodListing.findById(req.params.id);
  if (!listing) {
    throw new AppError('Food listing not found', 404, 'LISTING_NOT_FOUND');
  }

  if (listing.donor.toString() !== req.user._id.toString()) {
    throw new AppError('You can only edit your own listings', 403, 'FORBIDDEN');
  }

  const updates = { ...req.body };
  const claimedServings = listing.totalServings - listing.availableServings;

  if (updates.totalServings !== undefined) {
    if (updates.totalServings < claimedServings) {
      throw new AppError(
        `Total servings cannot be less than already claimed servings (${claimedServings})`,
        409,
        'SERVINGS_BELOW_CLAIMED'
      );
    }
    updates.availableServings = updates.totalServings - claimedServings;
    if (updates.estimatedWeightKg === undefined) {
      updates.estimatedWeightKg = Number((updates.totalServings * ESTIMATED_KG_PER_SERVING).toFixed(2));
    }
  }

  const nextStart = updates.pickupWindowStart ? new Date(updates.pickupWindowStart) : listing.pickupWindowStart;
  const nextEnd = updates.pickupWindowEnd ? new Date(updates.pickupWindowEnd) : listing.pickupWindowEnd;
  const nextExpires = updates.expiresAt ? new Date(updates.expiresAt) : listing.expiresAt;

  if (nextEnd <= nextStart) {
    throw new AppError('Pickup window end must be after start time', 400, 'INVALID_WINDOW');
  }
  if (nextExpires < nextEnd) {
    throw new AppError('Expiry time cannot be earlier than pickup window end', 400, 'INVALID_EXPIRY');
  }

  Object.assign(listing, {
    ...updates,
    pickupWindowStart: nextStart,
    pickupWindowEnd: nextEnd,
    expiresAt: nextExpires,
  });

  if (listing.availableServings > 0 && listing.status === 'reserved' && listing.expiresAt > new Date()) {
    listing.status = 'available';
  }

  await listing.save();
  await listing.populate('donor', 'name organization neighborhood');

  res.status(200).json({
    success: true,
    data: {
      listing: listing.toJSON(),
    },
  });
});

export const deleteListing = asyncHandler(async (req, res) => {
  const listing = await FoodListing.findById(req.params.id);
  if (!listing) {
    throw new AppError('Food listing not found', 404, 'LISTING_NOT_FOUND');
  }

  if (listing.donor.toString() !== req.user._id.toString()) {
    throw new AppError('You can only delete your own listings', 403, 'FORBIDDEN');
  }

  const activeClaims = await Claim.countDocuments({
    listing: listing._id,
    status: { $in: ['pending', 'confirmed'] },
  });

  if (activeClaims > 0) {
    throw new AppError(
      'Cannot delete a listing with active claims. Please reject or complete pending claims first.',
      409,
      'ACTIVE_CLAIMS_EXIST'
    );
  }

  await Claim.deleteMany({ listing: listing._id });
  await listing.deleteOne();

  res.status(200).json({
    success: true,
    data: {
      deletedId: listing._id.toString(),
    },
  });
});
