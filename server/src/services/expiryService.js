import { FoodListing } from '../models/FoodListing.js';

/**
 * Transitions overdue listings from "available" to "expired".
 * Called lazily on read/claim paths and periodically if desired.
 */
export async function syncExpiredListings() {
  const now = new Date();
  const result = await FoodListing.updateMany(
    {
      status: 'available',
      expiresAt: { $lte: now },
    },
    {
      $set: { status: 'expired' },
    }
  );
  return result.modifiedCount || 0;
}
