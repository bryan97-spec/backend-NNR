import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import UserEntity from '../models/database/userEntity';
import { blacklistToken } from '../utils/tokenBlacklist';

const register = async (req: Request, res: Response): Promise<Response> => {
  try {
    const { user_name, password, display_name, role } = req.body as {
      user_name: string;
      password: string;
      display_name?: string;
      role?: 'admin' | 'player';
    };
    if (role && role !== 'admin' && role !== 'player') {
      return res.status(400).json({ message: 'Invalid role' });
    }
    const existingUser = await UserEntity.findByUserName(user_name);
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }
    const user = await UserEntity.createUser(user_name, password, display_name, role);
    return res.status(201).json({ message: 'User created', user_name: user.user_name });
  } catch (error) {
    return res.status(500).json({ message: 'Server error' });
  }
};

const login = async (req: Request, res: Response): Promise<Response> => {
  try {
    const { user_name: user_name, password } = req.body as { user_name: string; password: string };
    const user = await UserEntity.findByUserName(user_name);
    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }
    const token = jwt.sign({ user_name: user.user_name }, process.env.JWT_SECRET as string, {
      expiresIn: '24h'
    });
    return res.json({ token });
  } catch (error) {
    return res.status(500).json({ message: 'Server error' });
  }
};

const logout = (req: Request, res: Response): Response => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(400).json({ message: 'Token required' });
  }

  const token = authHeader.split(' ')[1];

  // Optional: verify token before blacklisting
  try {
    jwt.verify(token, process.env.JWT_SECRET as string);
  } catch {
    return res.status(400).json({ message: 'Invalid token' });
  }

  blacklistToken(token);

  return res.json({ message: 'Logged out successfully' });
};

const updateDisplayName = async (req: Request, res: Response): Promise<Response> => {
  // TODO: fix this to do wihtout user_name in request
  try {
    const { user_name: user_name, display_name } = req.body as { user_name: string; display_name: string };
    if (!user_name || !display_name) {
      return res.status(400).json({ message: 'User name and display name are required' });
    }
    const user = await UserEntity.findByUserName(user_name);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    user.display_name = display_name;
    await user.save();
    return res.json({ message: 'Display name updated' });
  } catch (error) {
    return res.status(500).json({ message: 'Server error' });
  }
};

export { register, login, logout, updateDisplayName };
