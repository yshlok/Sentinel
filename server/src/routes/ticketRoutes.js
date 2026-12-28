import { Router } from 'express';
import {
  createTicket,
  deleteTicket,
  getTicket,
  listTickets,
  transitionTicket,
  updateTicket
} from '../controllers/ticketController.js';
import { authenticate, requireRole } from '../middleware/authMiddleware.js';
import { asyncHandler } from '../middleware/errorMiddleware.js';

const router = Router();

router.use(authenticate);

router.get('/', asyncHandler(listTickets));
router.post('/', asyncHandler(createTicket));
router.get('/:id', asyncHandler(getTicket));
router.patch('/:id', asyncHandler(updateTicket));
router.patch('/:id/transition', asyncHandler(transitionTicket));
router.delete('/:id', requireRole('lead'), asyncHandler(deleteTicket));

export default router;
