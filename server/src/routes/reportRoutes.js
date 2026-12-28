import { Router } from 'express';
import { exportReport } from '../controllers/reportController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { asyncHandler } from '../middleware/errorMiddleware.js';

const router = Router();

router.use(authenticate);
router.get('/export', asyncHandler(exportReport));

export default router;
