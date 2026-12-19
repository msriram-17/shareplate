import mongoose from 'mongoose';
import { ESTIMATED_CO2_KG_PER_KG_FOOD } from '../config/constants.js';
import { Claim } from '../models/Claim.js';
import { FoodListing } from '../models/FoodListing.js';
import { User } from '../models/User.js';
import { syncExpiredListings } from './expiryService.js';

export async function getCommunityImpact() {
  await syncExpiredListings();

  const [completedAgg, activeAgg, categoryAgg, userCount, recentPickups] = await Promise.all([
    Claim.aggregate([
      { $match: { status: 'picked_up' } },
      {
        $group: {
          _id: null,
          totalMealsRescued: { $sum: '$servingsClaimed' },
          totalWeightKg: { $sum: '$estimatedWeightKg' },
          completedHandovers: { $sum: 1 },
        },
      },
    ]),
    FoodListing.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          servings: { $sum: '$availableServings' },
        },
      },
    ]),
    FoodListing.aggregate([
      {
        $group: {
          _id: '$category',
          listings: { $sum: 1 },
          totalServings: { $sum: '$totalServings' },
        },
      },
      { $sort: { totalServings: -1 } },
    ]),
    User.countDocuments(),
    Claim.find({ status: 'picked_up' })
      .sort({ completedAt: -1 })
      .limit(5)
      .populate('listing', 'title category neighborhood')
      .populate('donor', 'name organization')
      .populate('recipient', 'name organization')
      .lean(),
  ]);

  const completed = completedAgg[0] || {
    totalMealsRescued: 0,
    totalWeightKg: 0,
    completedHandovers: 0,
  };

  const totalWeightKg = Number(completed.totalWeightKg.toFixed(1));
  const co2SavedKg = Number((totalWeightKg * ESTIMATED_CO2_KG_PER_KG_FOOD).toFixed(1));

  const statusMap = activeAgg.reduce((acc, row) => {
    acc[row._id] = row;
    return acc;
  }, {});

  const availableListings = statusMap.available?.count || 0;
  const availableServingsNow = statusMap.available?.servings || 0;
  const totalListings = activeAgg.reduce((sum, row) => sum + row.count, 0);

  return {
    totalMealsRescued: completed.totalMealsRescued,
    totalWeightKg,
    co2SavedKg,
    completedHandovers: completed.completedHandovers,
    availableListings,
    availableServingsNow,
    totalListings,
    communityMembers: userCount,
    categoryBreakdown: categoryAgg.map((row) => ({
      category: row._id,
      listings: row.listings,
      totalServings: row.totalServings,
    })),
    recentPickups: recentPickups.map((item) => ({
      id: item._id.toString(),
      servingsClaimed: item.servingsClaimed,
      estimatedWeightKg: item.estimatedWeightKg,
      completedAt: item.completedAt,
      title: item.listing?.title || 'Rescued meal',
      category: item.listing?.category || 'Other',
      neighborhood: item.listing?.neighborhood || '',
      donorName: item.donor?.organization || item.donor?.name || 'Donor',
      recipientName: item.recipient?.organization || item.recipient?.name || 'Recipient',
    })),
  };
}

export async function getUserImpact(userId) {
  const objectId = new mongoose.Types.ObjectId(userId);

  const [donatedAgg, receivedAgg, myListingsCount, pendingIncomingCount, activeOutgoingCount] =
    await Promise.all([
      Claim.aggregate([
        { $match: { donor: objectId, status: 'picked_up' } },
        {
          $group: {
            _id: null,
            mealsShared: { $sum: '$servingsClaimed' },
            weightKg: { $sum: '$estimatedWeightKg' },
          },
        },
      ]),
      Claim.aggregate([
        { $match: { recipient: objectId, status: 'picked_up' } },
        {
          $group: {
            _id: null,
            mealsRescued: { $sum: '$servingsClaimed' },
            weightKg: { $sum: '$estimatedWeightKg' },
          },
        },
      ]),
      FoodListing.countDocuments({ donor: objectId }),
      Claim.countDocuments({ donor: objectId, status: { $in: ['pending', 'confirmed'] } }),
      Claim.countDocuments({ recipient: objectId, status: { $in: ['pending', 'confirmed'] } }),
    ]);

  const mealsShared = donatedAgg[0]?.mealsShared || 0;
  const mealsRescued = receivedAgg[0]?.mealsRescued || 0;
  const totalWeightKg = Number(
    ((donatedAgg[0]?.weightKg || 0) + (receivedAgg[0]?.weightKg || 0)).toFixed(1)
  );

  return {
    mealsShared,
    mealsRescued,
    totalWeightKg,
    co2SavedKg: Number((totalWeightKg * ESTIMATED_CO2_KG_PER_KG_FOOD).toFixed(1)),
    myListingsCount,
    pendingIncomingCount,
    activeOutgoingCount,
  };
}
