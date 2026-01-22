import 'dotenv/config';
import http from 'http';
import app from './app';
import sequelize from './config/sequelize';
import './models';
import jwt from 'jsonwebtoken';
import { Op } from 'sequelize';
import path from 'path';
import { Worker } from 'worker_threads';
import { WebSocketServer, WebSocket } from 'ws';
import { RoomModel, RoomState, RoomUserModel } from './models';
import { ensureWorldsForRooms, restartWorldForRoom } from './services/worldIpcManager';

const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET as string;

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

type ClientSession = {
  userName: string;
  rooms: Set<number>;
};

const clients = new Map<WebSocket, ClientSession>();
const roomSubscriptions = new Map<number, Set<WebSocket>>();

const sendMessage = (ws: WebSocket, payload: Record<string, unknown>): void => {
  ws.send(JSON.stringify(payload));
};

const addSocketToRoom = (ws: WebSocket, roomId: number): void => {
  let roomSockets = roomSubscriptions.get(roomId);
  if (!roomSockets) {
    roomSockets = new Set<WebSocket>();
    roomSubscriptions.set(roomId, roomSockets);
  }
  roomSockets.add(ws);
  const session = clients.get(ws);
  if (session) {
    session.rooms.add(roomId);
  }
};

const removeSocketFromRoom = (ws: WebSocket, roomId: number): void => {
  const roomSockets = roomSubscriptions.get(roomId);
  if (roomSockets) {
    roomSockets.delete(ws);
    if (roomSockets.size === 0) {
      roomSubscriptions.delete(roomId);
    }
  }
  const session = clients.get(ws);
  if (session) {
    session.rooms.delete(roomId);
  }
};

wss.on('connection', (ws, request) => {
  try {
    const url = new URL(request.url ?? '', 'http://localhost');
    const token = url.searchParams.get('token');
    if (!token) {
      ws.close(1008, 'Missing token');
      return;
    }
    const payload = jwt.verify(token, JWT_SECRET) as { user_name: string };
    clients.set(ws, { userName: payload.user_name, rooms: new Set<number>() });
    sendMessage(ws, { type: 'connected', userName: payload.user_name });
  } catch (error) {
    ws.close(1008, 'Invalid token');
    return;
  }

  ws.on('message', async (data) => {
    try {
      const session = clients.get(ws);
      if (!session) {
        ws.close(1011, 'Session not found');
        return;
      }
      const message = JSON.parse(data.toString()) as {
        type: string;
        roomId?: number;
        roomIds?: number[];
      };

      if (message.type === 'join_room' && message.roomId) {
        const membership = await RoomUserModel.findOne({
          where: { room_id: message.roomId, user_name: session.userName }
        });
        if (!membership) {
          sendMessage(ws, { type: 'error', message: 'User not in room' });
          return;
        }
        addSocketToRoom(ws, message.roomId);
        sendMessage(ws, { type: 'joined_room', roomId: message.roomId });
        return;
      }

      if (message.type === 'join_rooms' && message.roomIds && message.roomIds.length > 0) {
        const uniqueRoomIds = Array.from(new Set(message.roomIds));
        const memberships = await RoomUserModel.findAll({
          where: { room_id: { [Op.in]: uniqueRoomIds }, user_name: session.userName }
        });
        const allowedRooms = new Set(memberships.map((membership) => membership.room_id));
        uniqueRoomIds.forEach((roomId) => {
          if (allowedRooms.has(roomId)) {
            addSocketToRoom(ws, roomId);
          }
        });
        sendMessage(ws, {
          type: 'joined_rooms',
          roomIds: Array.from(allowedRooms)
        });
        return;
      }

      if (message.type === 'leave_room' && message.roomId) {
        removeSocketFromRoom(ws, message.roomId);
        sendMessage(ws, { type: 'left_room', roomId: message.roomId });
        return;
      }

      sendMessage(ws, { type: 'error', message: 'Unknown message type' });
    } catch (error) {
      sendMessage(ws, { type: 'error', message: 'Invalid message payload' });
    }
  });

  ws.on('close', () => {
    const session = clients.get(ws);
    if (session) {
      session.rooms.forEach((roomId) => removeSocketFromRoom(ws, roomId));
      clients.delete(ws);
    }
  });
});

const startServer = async (): Promise<void> => {
  try {
    await sequelize.authenticate();
    await sequelize.sync();
    const rooms = await RoomModel.findAll({
      attributes: ['id'],
      where: { state: { [Op.ne]: RoomState.ended } }
    });
    await ensureWorldsForRooms(rooms.map((room) => room.id));
    startRoomStateWorker();
    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to connect to database', error);
    process.exit(1);
  }
};

const startRoomStateWorker = (): void => {
  // __dirname will be:
  // - dist/ when you run: node dist/server.js  (recommended)
  // - src/  when you run with ts-node (not recommended for workers)
  //
  // We want the worker to always be the compiled JS under dist/.
  const distRoot =
    path.basename(__dirname) === "dist"
      ? __dirname
      : path.resolve(__dirname, "..", "dist");

  const workerPath = path.resolve(distRoot, "workers", "roomStateWorker.js");

  const worker = new Worker(workerPath); // no execArgv needed

  worker.on("message", async (message: { type?: string; roomId?: number }) => {
    if (message?.type === "room-restart" && typeof message.roomId === "number") {
      await restartWorldForRoom(message.roomId);
    }
  });

  worker.on("error", (error) => {
    console.error("Room state worker error", error);
  });

  worker.on("exit", (code) => {
    console.warn(`Room state worker exited with code ${code}`);
  });
};

startServer();
