import { Claim } from '../models/Claim.js';
import { createAtomicClaim, transitionClaimStatus } from '../services/claimService.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const createClaim = asyncHandler(async (req, res) => {
  const { listingId, servingsClaimed, pickupNote, pickupEta } = req.body;

  const claim = await createAtomicClaim({
    listingId,
    recipientId: req.user._id,
    servingsClaimed,
    pickupNote,
    pickupEta,
  });

  res.status(201).json({
    success: true,
    data: {
      claim: claim.toJSON(),
    },
  });
});

export const getMyClaims = asyncHandler(async (req, res) => {
  const claims = await Claim.find({ recipient: req.user._id })
    .sort({ createdAt: -1 })
    .populate('listing', 'title category neighborhood pickupAddress pickupInstructions pickupWindowStart pickupWindowEnd expiresAt status imageUrl unit')
    .populate('donor', 'name organization neighborhood phone');

  res.status(200).json({
    success: true,
    data: {
      items: claims.map((c) => c.toJSON()),
    },
  });
});

export const getIncomingClaims = asyncHandler(async (req, res) => {
  const claims = await Claim.find({ donor: req.user._id })
    .sort({ createdAt: -1 })
    .populate('listing', 'title category neighborhood pickupAddress pickupWindowStart pickupWindowEnd expiresAt status imageUrl unit')
    .populate('recipient', 'name organization neighborhood phone');

  res.status(200).json({
    success: true,
    data: {
      items: claims.map((c) => c.toJSON()),
    },
  });
});

export const getClaimById = asyncHandler(async (req, res) => {
  const claim = await Claim.findById(req.params.id)
    .populate('listing', 'title category neighborhood pickupAddress pickupInstructions pickupWindowStart pickupWindowEnd expiresAt status imageUrl unit')
    .populate('donor', 'name organization neighborhood phone')
    .populate('recipient', 'name organization neighborhood phone');

  if (!claim) {
    throw new AppError('Claim not found', 404, 'CLAIM_NOT_FOUND');
  }

  const userId = req.user._id.toString();
  if (claim.donor._id.toString() !== userId && claim.recipient._id.toString() !== userId) {
    throw new AppError('You are not authorized to view this claim', 403, 'FORBIDDEN');
  }

  res.status(200).json({
    success: true,
    data: {
      claim: claim.toJSON(),
    },
  });
});

export const updateClaimStatus = asyncHandler(async (req, res) => {
  const { status, note, pickupCode } = req.body;

  const claim = await transitionClaimStatus({
    claimId: req.params.id,
    actorId: req.user._id,
    targetStatus: status,
    note,
    pickupCode,
  });

  res.status(200).json({
    success: true,
    data: {
      claim: claim.toJSON(),
    },
  });
});
