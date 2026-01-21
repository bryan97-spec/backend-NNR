import { Router } from 'express';
import { addUsersToRoom, createRoom, listRooms } from '../controllers/roomController';

const router = Router();

router.post('/', createRoom);
router.post('/:roomId/users', addUsersToRoom);
router.get('/', listRooms);

export default router;
