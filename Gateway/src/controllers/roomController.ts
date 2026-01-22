import { Request, Response } from 'express';
import { Op } from 'sequelize';
import { RoomModel, RoomUserModel, UserModel } from '../models';

const createRoom = async (req: Request, res: Response): Promise<Response> => {
  try {
    const { name, userIds } = req.body as { name: string; userIds?: number[] };
    if (!name) {
      return res.status(400).json({ message: 'Room name is required' });
    }
    const room = await RoomModel.create({ name });
    if (userIds && userIds.length > 0) {
      const uniqueUserIds = Array.from(new Set(userIds));
      await RoomUserModel.bulkCreate(
        uniqueUserIds.map((userId) => ({ room_id: room.id, user_id: userId })),
        { ignoreDuplicates: true }
      );
    }
    return res.status(201).json({ message: 'Room created', roomId: room.id });
  } catch (error) {
    return res.status(500).json({ message: 'Server error' });
  }
};

const enterRoom = async (req: Request, res: Response): Promise<Response> => {
  try {
    const roomId = Number(req.params.roomId);
    const { userId } = req.body as { userId: number };

    if (!roomId || !userId) {
      return res.status(400).json({ message: 'Room id and user id are required' });
    }

    const room = await RoomModel.findByPk(roomId);
    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }

    const user = await UserModel.findByPk(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const existing = await RoomUserModel.findOne({
      where: {
        room_id: roomId,
        user_id: userId
      }
    });

    if (existing) {
      return res.status(200).json({ message: 'User already in room' });
    }

    await RoomUserModel.create({
      room_id: roomId,
      user_id: userId
    });

    return res.status(200).json({
      message: 'Entered room successfully',
      roomId,
      userId
    });
  } catch (error) {
    return res.status(500).json({ message: 'Server error' });
  }
};

const addUsersToRoom = async (req: Request, res: Response): Promise<Response> => {
  try {
    const roomId = Number(req.params.roomId);
    const { userIds } = req.body as { userIds: number[] };
    if (!roomId || !userIds || userIds.length === 0) {
      return res.status(400).json({ message: 'Room id and user ids are required' });
    }
    const room = await RoomModel.findByPk(roomId);
    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }
    const users = await UserModel.findAll({
      where: { id: { [Op.in]: userIds } }
    });
    if (users.length === 0) {
      return res.status(400).json({ message: 'No valid users found' });
    }
    const uniqueUserIds = Array.from(new Set(users.map((user) => user.id)));
    await RoomUserModel.bulkCreate(
      uniqueUserIds.map((userId) => ({ room_id: roomId, user_id: userId })),
      { ignoreDuplicates: true }
    );
    return res.json({ message: 'Users added to room' });
  } catch (error) {
    return res.status(500).json({ message: 'Server error' });
  }
};

const listRooms = async (_req: Request, res: Response): Promise<Response> => {
  try {
    const rooms = await RoomModel.findAll({
      include: [
        {
          model: UserModel,
          attributes: ['id', 'user_id'],
          through: { attributes: [] }
        }
      ]
    });
    return res.json(rooms);
  } catch (error) {
    return res.status(500).json({ message: 'Server error' });
  }
};

export { createRoom, addUsersToRoom, listRooms, enterRoom };
