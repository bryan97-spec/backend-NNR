import net from 'net';
import path from 'path';
import { spawn, ChildProcessWithoutNullStreams } from 'child_process';

type WorldHandle = {
  roomId: number;
  port: number;
  process?: ChildProcessWithoutNullStreams;
  socket?: net.Socket;
  connecting: boolean;
  lastConnectedAt?: Date;
};

const worldHandles = new Map<number, WorldHandle>();

const getBasePort = (): number => {
  const raw = Number(process.env.WORLD_SERVER_BASE_PORT ?? '5000');
  return Number.isFinite(raw) ? raw : 5000;
};

const getHost = (): string => process.env.WORLD_SERVER_HOST ?? '127.0.0.1';

const getReconnectDelayMs = (): number => {
  const raw = Number(process.env.WORLD_SERVER_RETRY_MS ?? '2000');
  return Number.isFinite(raw) ? raw : 2000;
};

const shouldAutostart = (): boolean => process.env.WORLD_SERVER_AUTOSTART !== 'false';

const getEngineBinaryPath = (): string =>
  process.env.WORLD_SERVER_BINARY ??
  // path.resolve(__dirname, '../../../Engine/App/AsioEngineServer');
  path.resolve(__dirname, "../../../Engine/out/build/x64-Debug/engine_server.exe");

const getWorldPort = (roomId: number): number => getBasePort() + roomId;

const ensureHandle = (roomId: number): WorldHandle => {
  let handle = worldHandles.get(roomId);
  if (!handle) {
    handle = {
      roomId,
      port: getWorldPort(roomId),
      connecting: false
    };
    worldHandles.set(roomId, handle);
  }
  return handle;
};

const startWorldProcess = (handle: WorldHandle): void => {
  if (!shouldAutostart()) {
    return;
  }

  if (handle.process && !handle.process.killed) {
    return;
  }

  const binaryPath = getEngineBinaryPath();
  const args = [String(handle.port)];
  const child = spawn(binaryPath, args, { stdio: 'inherit' });
  handle.process = child;
  child.on('exit', (code, signal) => {
    console.warn(
      `World server for room ${handle.roomId} exited (code=${code ?? 'n/a'}, signal=${signal ?? 'n/a'}).`
    );
    if (handle.process === child) {
      handle.process = undefined;
    }
  });
};

const scheduleReconnect = (handle: WorldHandle): void => {
  const delay = getReconnectDelayMs();
  setTimeout(() => {
    connectToWorld(handle);
  }, delay);
};

const connectToWorld = (handle: WorldHandle): void => {
  if (handle.connecting) {
    return;
  }
  if (handle.socket && !handle.socket.destroyed) {
    return;
  }

  handle.connecting = true;
  const socket = net.connect({ host: getHost(), port: handle.port }, () => {
    handle.socket = socket;
    handle.connecting = false;
    handle.lastConnectedAt = new Date();
    console.log(`IPC connected for room ${handle.roomId} on port ${handle.port}.`);
  });

  socket.on('error', (error) => {
    console.warn(`IPC connection failed for room ${handle.roomId}: ${error.message}`);
    handle.connecting = false;
    if (!socket.destroyed) {
      socket.destroy();
    }
  });

  socket.on('close', () => {
    if (handle.socket === socket) {
      handle.socket = undefined;
    }
    handle.connecting = false;
    scheduleReconnect(handle);
  });
};

export const ensureWorldForRoom = async (roomId: number): Promise<void> => {
  const handle = ensureHandle(roomId);
  startWorldProcess(handle);
  connectToWorld(handle);
};

export const restartWorldForRoom = async (roomId: number): Promise<void> => {
  stopWorldForRoom(roomId);
  await ensureWorldForRoom(roomId);
};

export const stopWorldForRoom = (roomId: number): void => {
  const handle = worldHandles.get(roomId);
  if (!handle) {
    return;
  }

  if (handle.socket && !handle.socket.destroyed) {
    handle.socket.destroy();
  }

  if (handle.process && !handle.process.killed) {
    handle.process.kill();
  }

  worldHandles.delete(roomId);
};

export const ensureWorldsForRooms = async (roomIds: number[]): Promise<void> => {
  await Promise.all(roomIds.map((roomId) => ensureWorldForRoom(roomId)));
};
