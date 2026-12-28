import { Router } from 'express';
import { getRules, updateRules } from '../controllers/ruleController.js';
import { authenticate, requireRole } from '../middleware/authMiddleware.js';
import { asyncHandler } from '../middleware/errorMiddleware.js';

const router = Router();

router.use(authenticate);
router.get('/', asyncHandler(getRules));
router.put('/', requireRole('lead'), asyncHandler(updateRules));

export default router;
