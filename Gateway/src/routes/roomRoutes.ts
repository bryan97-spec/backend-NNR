import { Router } from 'express';
import { addUsersToRoom, createRoom, listRooms, enterRoom, leaveRoom, startRoom } from '../controllers/roomController';
import { authMiddleware } from '../middlewares/authMiddleware';
import { adminMiddleware } from '../middlewares/adminMiddleware';

const router = Router();

router.post('/', authMiddleware, adminMiddleware, createRoom);
router.post('/:roomId/users', authMiddleware, adminMiddleware, addUsersToRoom);
router.post('/:roomId/enter', authMiddleware, enterRoom);
router.post('/:roomId/leave', authMiddleware, leaveRoom);
router.post('/:roomId/start', authMiddleware, adminMiddleware, startRoom);
router.get('/', listRooms);

export default router;
