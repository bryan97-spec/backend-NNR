import express from 'express';
const cors = require("cors");
import authRoutes from './routes/authRoutes';
import roomRoutes from './routes/roomRoutes';

const app = express();

app.use(cors({
  origin: [
    "http://localhost:3000",
    "http://localhost:4000"
  ],
  credentials: true
}));

// Middleware
app.use(express.json());

// Routes
app.use('/auth', authRoutes);
app.use('/rooms', roomRoutes);

export default app;
