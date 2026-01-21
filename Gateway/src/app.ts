import express from 'express';
import authRoutes from './routes/authRoutes';
import roomRoutes from './routes/roomRoutes';

const app = express();

// Middleware
app.use(express.json());

// Routes
app.use('/auth', authRoutes);
app.use('/rooms', roomRoutes);

export default app;
