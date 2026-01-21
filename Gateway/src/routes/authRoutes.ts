import { Router } from 'express';
import { register, login, logout, updateDisplayName } from '../controllers/authController';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.post('/logout', logout);
router.put('/display-name', updateDisplayName);

export default router;
