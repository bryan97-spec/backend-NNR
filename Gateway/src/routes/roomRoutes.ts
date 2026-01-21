import { Router } from 'express';
import { addUsersToRoom, createRoom, listRooms } from '../controllers/roomController';
import { authMiddleware } from '../middlewares/authMiddleware';
import { adminMiddleware } from '../middlewares/adminMiddleware';

const router = Router();

router.post('/', authMiddleware, adminMiddleware, createRoom);
router.post('/:roomId/users', authMiddleware, adminMiddleware, addUsersToRoom);
router.get('/', listRooms);

export default router;
