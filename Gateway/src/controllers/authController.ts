import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import UserModel from '../models/userModel';

const register = async (req: Request, res: Response): Promise<Response> => {
  try {
    const { user_id, password } = req.body as { user_id: string; password: string };
    const existingUser = await UserModel.findByUserId(user_id);
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }
    const user = await UserModel.createUser(user_id, password);
    return res.status(201).json({ message: 'User created', userId: user.id });
  } catch (error) {
    return res.status(500).json({ message: 'Server error' });
  }
};

const login = async (req: Request, res: Response): Promise<Response> => {
  try {
    const { user_id, password } = req.body as { user_id: string; password: string };
    const user = await UserModel.findByUserId(user_id);
    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }
    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET as string, {
      expiresIn: '24h'
    });
    return res.json({ token });
  } catch (error) {
    return res.status(500).json({ message: 'Server error' });
  }
};

const logout = (_req: Request, res: Response): Response => {
  // For JWT, logout is handled client-side by discarding the token
  return res.json({ message: 'Logged out successfully' });
};

export { register, login, logout };
