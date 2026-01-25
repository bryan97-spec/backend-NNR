import 'dotenv/config';
import http from 'http';
import app from './app';
import sequelize from './config/sequelize';
import './models/database';
import { Op } from 'sequelize';
import path from 'path';
import { Worker } from 'worker_threads';
import { WebSocketServer } from 'ws';
import { RoomEntity, RoomState } from './models/database';
import { AppContext } from './appContext';
import { WorkerMessageType } from './workers/WorkerMessageType';

const PORT = process.env.PORT || 3000;
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });
wss.on('connection', async (ws, request) => {
  await AppContext.wsHub.handleConnection(ws, request);
});

const startServer = async (): Promise<void> => {
  try {
    await sequelize.authenticate();
    const shouldAlter = process.env.SEQUELIZE_SYNC_ALTER === 'true';
    const shouldForce = process.env.SEQUELIZE_SYNC_FORCE === 'true';
    await sequelize.sync({ alter: shouldAlter, force: shouldForce });

    const rooms = await AppContext.roomManager.forceStartAllRooms();
    rooms.map(async room => {
      await room.restartWorld();
    });
    // AppContext.roomManager.ensureRooms(endedRooms.map((room) => room.id));

    // startRoomStateWorker();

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


  // received room-start message from worker thread so now we start world in the room
  worker.on("message", async (message: { type?: WorkerMessageType; roomId?: number }) => {

    // Messages handler switcher
    if (message?.type === WorkerMessageType.RESTART_ROOM && typeof message.roomId === "number") {
      await AppContext.roomManager.restartWorldForRoom(message.roomId);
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
