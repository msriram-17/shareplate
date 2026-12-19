import { Router } from 'express';
import * as statsController from '../controllers/statsController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/summary', statsController.getSummaryStats);
router.get('/my', requireAuth, statsController.getMyStats);

export default router;
