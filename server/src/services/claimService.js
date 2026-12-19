import { ESTIMATED_KG_PER_SERVING } from '../config/constants.js';
import { Claim } from '../models/Claim.js';
import { FoodListing } from '../models/FoodListing.js';
import { AppError } from '../utils/AppError.js';
import { generatePickupCode } from '../utils/pickupCode.js';
import { syncExpiredListings } from './expiryService.js';

const ALLOWED_TRANSITIONS = {
  pending: ['confirmed', 'rejected', 'cancelled'],
  confirmed: ['picked_up', 'cancelled'],
  picked_up: [],
  cancelled: [],
  rejected: [],
};

/**
 * Atomically reserves servings from an active food listing.
 * Uses conditional findOneAndUpdate to prevent over-claiming under concurrent requests.
 */
export async function createAtomicClaim({ listingId, recipientId, servingsClaimed, pickupNote, pickupEta }) {
  await syncExpiredListings();

  const existingListing = await FoodListing.findById(listingId);
  if (!existingListing) {
    throw new AppError('Food listing not found', 404, 'LISTING_NOT_FOUND');
  }

  if (existingListing.donor.toString() === recipientId.toString()) {
    throw new AppError('You cannot claim your own food listing', 400, 'SELF_CLAIM_FORBIDDEN');
  }

  if (existingListing.status === 'expired' || existingListing.expiresAt <= new Date()) {
    throw new AppError('This food listing has expired', 409, 'LISTING_EXPIRED');
  }

  if (existingListing.status !== 'available') {
    throw new AppError(
      `This listing is currently ${existingListing.status} and cannot be claimed`,
      409,
      'LISTING_UNAVAILABLE'
    );
  }

  // Conditional atomic decrement prevents race conditions / double booking
  const updatedListing = await FoodListing.findOneAndUpdate(
    {
      _id: listingId,
      status: 'available',
      expiresAt: { $gt: new Date() },
      availableServings: { $gte: servingsClaimed },
    },
    {
      $inc: { availableServings: -servingsClaimed },
    },
    { new: true }
  );

  if (!updatedListing) {
    throw new AppError(
      `Not enough servings available. Please refresh and try a smaller quantity.`,
      409,
      'INSUFFICIENT_SERVINGS'
    );
  }

  // Mark listing reserved if all servings are now claimed
  if (updatedListing.availableServings === 0) {
    updatedListing.status = 'reserved';
    await updatedListing.save();
  }

  const perServingKg =
    updatedListing.totalServings > 0
      ? updatedListing.estimatedWeightKg / updatedListing.totalServings
      : ESTIMATED_KG_PER_SERVING;

  const estimatedWeightKg = Number((servingsClaimed * perServingKg).toFixed(2));

  try {
    const claim = await Claim.create({
      listing: updatedListing._id,
      donor: updatedListing.donor,
      recipient: recipientId,
      servingsClaimed,
      estimatedWeightKg,
      pickupNote: pickupNote || '',
      pickupEta: pickupEta ? new Date(pickupEta) : null,
      pickupCode: generatePickupCode(),
      status: 'pending',
      statusHistory: [
        {
          status: 'pending',
          changedBy: recipientId,
          note: pickupNote || 'Claim requested',
        },
      ],
    });

    return claim.populate([
      { path: 'listing', select: 'title category neighborhood pickupAddress pickupWindowStart pickupWindowEnd expiresAt status imageUrl unit' },
      { path: 'donor', select: 'name organization neighborhood phone' },
      { path: 'recipient', select: 'name organization neighborhood phone' },
    ]);
  } catch (err) {
    // Compensating rollback so servings are never lost if Claim creation fails
    await restoreListingServings(updatedListing._id, servingsClaimed);
    throw err;
  }
}

export async function restoreListingServings(listingId, servings) {
  const listing = await FoodListing.findById(listingId);
  if (!listing) return;

  const nextAvailable = Math.min(listing.totalServings, listing.availableServings + servings);
  listing.availableServings = nextAvailable;

  if (listing.status === 'reserved' && listing.expiresAt > new Date()) {
    listing.status = 'available';
  } else if (listing.expiresAt <= new Date() && listing.status !== 'completed') {
    listing.status = 'expired';
  }

  await listing.save();
}

export async function transitionClaimStatus({ claimId, actorId, targetStatus, note, pickupCode }) {
  const claim = await Claim.findById(claimId);
  if (!claim) {
    throw new AppError('Claim not found', 404, 'CLAIM_NOT_FOUND');
  }

  const isDonor = claim.donor.toString() === actorId.toString();
  const isRecipient = claim.recipient.toString() === actorId.toString();

  if (!isDonor && !isRecipient) {
    throw new AppError('You are not authorized to modify this claim', 403, 'FORBIDDEN');
  }

  const allowed = ALLOWED_TRANSITIONS[claim.status] || [];
  if (!allowed.includes(targetStatus)) {
    throw new AppError(
      `Cannot transition claim from "${claim.status}" to "${targetStatus}"`,
      409,
      'INVALID_STATUS_TRANSITION'
    );
  }

  // Enforce role-specific actions
  if (['confirmed', 'rejected', 'picked_up'].includes(targetStatus) && !isDonor) {
    throw new AppError('Only the donor can confirm, reject, or complete a pickup', 403, 'DONOR_ONLY_ACTION');
  }

  if (targetStatus === 'picked_up' && pickupCode) {
    if (pickupCode.trim().toUpperCase() !== claim.pickupCode.toUpperCase()) {
      throw new AppError('Pickup verification code does not match', 400, 'INVALID_PICKUP_CODE');
    }
  }

  // Atomically guard against double transitions under concurrent updates
  const updatedClaim = await Claim.findOneAndUpdate(
    { _id: claimId, status: claim.status },
    {
      $set: {
        status: targetStatus,
        ...(targetStatus === 'picked_up' ? { completedAt: new Date() } : {}),
        ...(targetStatus === 'cancelled' || targetStatus === 'rejected'
          ? { cancelledReason: note || '' }
          : {}),
      },
      $push: {
        statusHistory: {
          status: targetStatus,
          changedBy: actorId,
          changedAt: new Date(),
          note: note || `Marked as ${targetStatus}`,
        },
      },
    },
    { new: true }
  );

  if (!updatedClaim) {
    throw new AppError('Claim status changed concurrently. Please refresh and retry.', 409, 'CONCURRENT_UPDATE');
  }

  // Side effects on the parent FoodListing
  if (targetStatus === 'cancelled' || targetStatus === 'rejected') {
    await restoreListingServings(claim.listing, claim.servingsClaimed);
  } else if (targetStatus === 'picked_up') {
    const [listing, activeOtherClaims] = await Promise.all([
      FoodListing.findById(claim.listing),
      Claim.countDocuments({
        listing: claim.listing,
        status: { $in: ['pending', 'confirmed'] },
      }),
    ]);

    if (listing && listing.availableServings === 0 && activeOtherClaims === 0) {
      listing.status = 'completed';
      await listing.save();
    }
  }

  return updatedClaim.populate([
    { path: 'listing', select: 'title category neighborhood pickupAddress pickupWindowStart pickupWindowEnd expiresAt status imageUrl unit' },
    { path: 'donor', select: 'name organization neighborhood phone' },
    { path: 'recipient', select: 'name organization neighborhood phone' },
  ]);
}
