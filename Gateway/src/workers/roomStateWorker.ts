import { parentPort } from 'worker_threads';
import sequelize from '../config/sequelize';
import { RoomEntity, RoomState } from '../models/database';
import { WorkerMessageType } from './WorkerMessageType';

type WorkerMessages = {
  type: WorkerMessageType;
  roomId: number;
};

const pollIntervalMs = Number(process.env.ROOM_MONITOR_INTERVAL_MS ?? '5000');

const pollEndedRooms = async (): Promise<void> => {

  // find out the rooms ended and set them started true to begin new world
  const endedRooms = await RoomEntity.findAll({
    where: {
      state: RoomState.ended
    }
  });

  for (const room of endedRooms) {
    room.state = RoomState.started;
    room.start_time = new Date();
    room.end_time = null;
    await room.save();
    const message: WorkerMessages = { type: WorkerMessageType.RESTART_ROOM, roomId: room.id };
    parentPort?.postMessage(message);
  }
};

const startWorker = async (): Promise<void> => {
  try {
    await sequelize.authenticate();
  } catch (error) {
    console.error('Room state worker failed to connect to database', error);
  }

  await pollEndedRooms();
  setInterval(() => {
    pollEndedRooms().catch((error) => {
      console.error('Room state worker poll failed', error);
    });
  }, pollIntervalMs);
};

process.on('unhandledRejection', (error) => {
  console.error('Room state worker unhandled rejection', error);
});

startWorker().catch((error) => {
  console.error('Room state worker failed to start', error);
});
