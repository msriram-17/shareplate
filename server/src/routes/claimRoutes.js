import { Router } from 'express';
import * as claimController from '../controllers/claimController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createClaimSchema,
  objectIdParamSchema,
  updateClaimStatusSchema,
} from '../validators/schemas.js';

const router = Router();

router.use(requireAuth);

router.post('/', validate(createClaimSchema), claimController.createClaim);
router.get('/my', claimController.getMyClaims);
router.get('/incoming', claimController.getIncomingClaims);
router.get('/:id', validate(objectIdParamSchema, 'params'), claimController.getClaimById);
router.patch(
  '/:id/status',
  validate(objectIdParamSchema, 'params'),
  validate(updateClaimStatusSchema),
  claimController.updateClaimStatus
);

export default router;
