import { Request, Response } from 'express';
import { Op } from 'sequelize';
import { RoomModel, RoomUserModel, UserModel } from '../models';

const createRoom = async (req: Request, res: Response): Promise<Response> => {
  try {
    const { name, userNames } = req.body as { name: string; userNames?: string[] };
    if (!name) {
      return res.status(400).json({ message: 'Room name is required' });
    }
    const room = await RoomModel.create({ name });
    if (userNames && userNames.length > 0) {
      const users = await UserModel.findAll({
        where: { user_name: { [Op.in]: userNames } }
      });
      if (users.length === 0) {
        return res.status(400).json({ message: 'No valid users found' });
      }
      const uniqueUserNames = Array.from(new Set(users.map((user) => user.user_name)));
      await RoomUserModel.bulkCreate(
        uniqueUserNames.map((userName) => ({ room_id: room.id, user_name: userName })),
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
    const userPayload = req.user;
    const userName = typeof userPayload === 'string' ? null : userPayload?.user_name;
    const roomId = Number(req.params.roomId);
    // const { user_name } = req.body as { user_name: string };

    if (!roomId || !userName) {
      return res.status(400).json({ message: 'Room id and user name are required' });
    }

    const room = await RoomModel.findByPk(roomId);
    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }

    
    const user = await UserModel.findByUserName(userName);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const existing = await RoomUserModel.findOne({
      where: {
        room_id: roomId,
        user_name: userName
      }
    });

    if (existing) {
      return res.status(200).json({ message: 'User already in room' });
    }

    await RoomUserModel.create({
      room_id: roomId,
      user_name: userName
    });

    return res.status(200).json({
      message: 'Entered room successfully',
      roomId,
      userName: userName
    });
  } catch (error) {
    return res.status(500).json({ message: 'Server error' });
  }
};

const leaveRoom = async (req: Request, res: Response): Promise<Response> => {
  try {
    const userPayload = req.user;
    const userName = typeof userPayload === 'string' ? null : userPayload?.user_name;
    const roomId = Number(req.params.roomId);

    if (!roomId || !userName) {
      return res.status(400).json({ message: 'Room id and user name are required' });
    }

    const deletedCount = await RoomUserModel.destroy({
      where: {
        room_id: roomId,
        user_name: userName
      }
    });

    if (deletedCount === 0) {
      return res.status(404).json({ message: 'User not in room' });
    }

    return res.status(200).json({
      message: 'Left room successfully',
      roomId,
      userName: userName
    });
  } catch (error) {
    return res.status(500).json({ message: 'Server error' });
  }
};

const addUsersToRoom = async (req: Request, res: Response): Promise<Response> => {
  try {
    const roomId = Number(req.params.roomId);
    const { userNames } = req.body as { userNames: string[] };
    if (!roomId || !userNames || userNames.length === 0) {
      return res.status(400).json({ message: 'Room id and user names are required' });
    }
    const room = await RoomModel.findByPk(roomId);
    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }
    const users = await UserModel.findAll({
      where: { user_name: { [Op.in]: userNames } }
    });
    if (users.length === 0) {
      return res.status(400).json({ message: 'No valid users found' });
    }
    const uniqueUserNames = Array.from(new Set(users.map((user) => user.user_name)));
    await RoomUserModel.bulkCreate(
      uniqueUserNames.map((userName) => ({ room_id: roomId, user_name: userName })),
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
          attributes: ['id', 'user_name'],
          through: { attributes: [] }
        }
      ]
    });
    return res.json(rooms);
  } catch (error) {
    return res.status(500).json({ message: 'Server error' });
  }
};

export { createRoom, addUsersToRoom, listRooms, enterRoom, leaveRoom };
