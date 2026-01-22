import { NextFunction, Request, Response } from 'express';
import { UserModel } from '../models';

export const adminMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> => {
  const userPayload = req.user;
  const userId = typeof userPayload === 'string' ? null : userPayload?.userId;

  if (!userId || typeof userId !== 'string') {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  const user = await UserModel.findByUserName(userId);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }

  next();
};
