import { NextFunction, Request, Response } from 'express';
import { UserModel } from '../models';

export const adminMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> => {
  const userPayload = req.user;
  const userName = typeof userPayload === 'string' ? null : userPayload?.user_name;

  if (!userName || typeof userName !== 'string') {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  const user = await UserModel.findByUserName(userName);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }

  next();
};
