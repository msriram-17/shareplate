import { getCommunityImpact, getUserImpact } from '../services/impactService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getSummaryStats = asyncHandler(async (_req, res) => {
  const summary = await getCommunityImpact();
  res.status(200).json({
    success: true,
    data: summary,
  });
});

export const getMyStats = asyncHandler(async (req, res) => {
  const stats = await getUserImpact(req.user._id);
  res.status(200).json({
    success: true,
    data: stats,
  });
});
