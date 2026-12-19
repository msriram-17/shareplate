import { Router } from 'express';
import * as listingController from '../controllers/listingController.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createListingSchema,
  listListingsQuerySchema,
  objectIdParamSchema,
  updateListingSchema,
} from '../validators/schemas.js';

const router = Router();

router.get(
  '/',
  optionalAuth,
  validate(listListingsQuerySchema, 'query'),
  listingController.listListings
);

router.get('/:id', validate(objectIdParamSchema, 'params'), listingController.getListingById);

router.post('/', requireAuth, validate(createListingSchema), listingController.createListing);

router.patch(
  '/:id',
  requireAuth,
  validate(objectIdParamSchema, 'params'),
  validate(updateListingSchema),
  listingController.updateListing
);

router.delete(
  '/:id',
  requireAuth,
  validate(objectIdParamSchema, 'params'),
  listingController.deleteListing
);

export default router;
