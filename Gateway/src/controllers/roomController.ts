import { Request, Response } from 'express';
import { Op } from 'sequelize';
import { RoomEntity, RoomUserEntity, UserEntity, RoomState } from '../models/database';
import { User } from '../models/User';
import { AppContext } from '../appContext';
import { parseOptionalNumber } from '../utils/parseOptionalNumber';
import { WorldState } from '../world/WorldState';


const createRoom = async (req: Request, res: Response): Promise<Response> => {
  try {
    const {
      name,
      userNames,
      width,
      height,
      map_number,
      max_players,
      speed,
      max_mins,
      army_grow_speed,
      initial_army_size,
      defense_rate,
      defense_base,
      background_player
    } = req.body as {
      name: string;
      userNames?: string[];
      width?: number | string;
      height?: number | string;
      map_number?: number | string;
      max_players?: number | string;
      speed?: number | string;
      max_mins?: number | string;
      army_grow_speed?: number | string;
      initial_army_size?: number | string;
      defense_rate?: number | string;
      defense_base?: number | string;
      background_player?: number | string;
    };
    if (!name) {
      return res.status(400).json({ message: 'Room name is required' });
    }
    const room = await RoomEntity.create({
      name,
      width: parseOptionalNumber(width),
      height: parseOptionalNumber(height),
      map_number: parseOptionalNumber(map_number),
      max_players: parseOptionalNumber(max_players),
      speed: parseOptionalNumber(speed),
      max_mins: parseOptionalNumber(max_mins),
      army_grow_speed: parseOptionalNumber(army_grow_speed),
      initial_army_size: parseOptionalNumber(initial_army_size),
      defense_rate: parseOptionalNumber(defense_rate),
      defense_base: parseOptionalNumber(defense_base),
      background_player: parseOptionalNumber(background_player)
    });
    if (userNames && userNames.length > 0) {
      const users = await UserEntity.findAll({
        where: { user_name: { [Op.in]: userNames } }
      });
      if (users.length === 0) {
        return res.status(400).json({ message: 'No valid users found' });
      }
      const uniqueUserNames = Array.from(new Set(users.map((user) => user.user_name)));
      await RoomUserEntity.bulkCreate(
        uniqueUserNames.map((userName) => ({ room_id: room.id, user_name: userName })),
        { ignoreDuplicates: true }
      );
    }
    await AppContext.roomManager.createRoom(room.id);
    return res.status(201).json({ message: 'Room created', roomId: room.id });
  } catch (error) {
    return res.status(500).json({ message: 'createRoom error' });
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

    const room = await RoomEntity.findByPk(roomId);
    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }


    const user = await UserEntity.findByUserName(userName);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    const userModel = new User(user);

    const existing = await RoomUserEntity.findOne({
      where: {
        room_id: roomId,
        user_name: userName
      }
    });

    if (!existing) {
      await RoomUserEntity.create({
        room_id: roomId,
        user_name: userName
      });
    }

    const wsToken = AppContext.sessionManager.issueWsToken({
      user_name: userName,
      roomId
    });

    let roomInstance = AppContext.roomManager.get(roomId);
    if (roomInstance == undefined) {
      throw new Error("no instance in room manager")
    } else {
      var state = await roomInstance.getWorldState();
      if (state == WorldState.InitPlayers) {
        // await roomInstance.addPlayer(userName);
        await userModel.joinRoom(roomId);

      } else {
        throw new Error("IPC connection issue, or world state is not lobby")
      }
    }

    return res.status(200).json({
      message: existing ? 'User already in room' : 'Entered room successfully',
      roomId,
      userName: userName,
      wsToken
    });
  } catch (error) {
    return res.status(500).json({ message: 'Server error' });
  }
};

const leaveRoom = async (req: Request, res: Response): Promise<Response> => {
  try {
    const userPayload = req.user;
    const userName =
      typeof userPayload === 'string' ? null : userPayload?.user_name;

    if (!userName) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    // 1. Find the room the user is in
    const roomUser = await RoomUserEntity.findOne({
      where: { user_name: userName }
    });

    if (!roomUser) {
      return res.status(404).json({ message: 'User not in room' });
    }

    const roomId = roomUser.room_id;

    // 2. Remove DB record
    await RoomUserEntity.destroy({
      where: {
        room_id: roomId,
        user_name: userName
      }
    });

    // 3. Update runtime state
    const room = AppContext.roomManager.get(roomId);
    if (room) {
      room.removePlayer(userName);
    }

    return res.status(200).json({
      message: 'Left room successfully',
      roomId,
      userName
    });
  } catch (error) {
    console.error('leaveRoom error:', error);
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
    const room = await RoomEntity.findByPk(roomId);
    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }
    const users = await UserEntity.findAll({
      where: { user_name: { [Op.in]: userNames } }
    });
    if (users.length === 0) {
      return res.status(400).json({ message: 'No valid users found' });
    }
    const uniqueUserNames = Array.from(new Set(users.map((user) => user.user_name)));
    await RoomUserEntity.bulkCreate(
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
    const rooms = await RoomEntity.findAll({
      include: [
        {
          model: UserEntity,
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

const startRoom = async (req: Request, res: Response): Promise<Response> => {
  try {
    const roomId = Number(req.params.roomId);
    if (!roomId) {
      return res.status(400).json({ message: 'Room id is required' });
    }

    const room = await RoomEntity.findByPk(roomId);
    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }

    if (room.state === RoomState.started) {
      return res.status(400).json({ message: 'Room already started' });
    }

    room.state = RoomState.started;
    room.start_time = new Date();
    await room.save();

    await AppContext.roomManager.createRoom(room.id);
    return res.status(200).json({ message: 'Room started', roomId: room.id });
  } catch (error) {
    return res.status(500).json({ message: 'Server error' });
  }
};

export { createRoom, addUsersToRoom, listRooms, enterRoom, leaveRoom, startRoom };
