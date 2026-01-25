import { Router } from 'express';
import { register, login, logout, updateDisplayName } from '../controllers/authController';
import { authMiddleware } from '../middlewares/authMiddleware';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.post('/logout', authMiddleware, logout);
router.post('/display-name', authMiddleware, updateDisplayName);

export default router;
