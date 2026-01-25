import { EventEmitter } from 'events';
import net from 'net';
import path from 'path';
import { spawn, ChildProcessWithoutNullStreams } from 'child_process';

export type IpcClientOptions = {
  roomId: number;
};

type PendingMessage = {
  type: string;
  [key: string]: unknown;
};

export class IpcClient extends EventEmitter {
  private socket?: net.Socket;
  private process?: ChildProcessWithoutNullStreams;
  private connecting = false;
  private buffer = '';

  constructor(private readonly options: IpcClientOptions) {
    super();
    this.on('error', (error) => {
      console.error('IPC client error', error);
    });
    this.connect();
  }

  send(payload: PendingMessage, timeoutMs = 2000): Promise<PendingMessage | null> {
    if (!this.socket || this.socket.destroyed) {
      return Promise.resolve(null);
    }
    const response = this.waitForResponse(timeoutMs);
    this.socket.write(`${JSON.stringify(payload)}\n`);
    return response;
  }

  restart(): boolean {
    const stopped = this.stop();
    const connected = this.connect();
    return stopped || connected;
  }

  stop(): boolean {
    let stopped = false;
    if (this.socket && !this.socket.destroyed) {
      this.socket.destroy();
      stopped = true;
    }
    if (this.process && !this.process.killed) {
      this.process.kill();
      stopped = true;
    }
    return stopped;
  }

  private connect(): boolean {
    if (this.connecting) {
      return false;
    }
    if (this.socket && !this.socket.destroyed) {
      return false;
    }

    this.connecting = true;
    this.startWorldProcess();

    const socket = net.connect({ host: this.getHost(), port: this.getPort() }, () => {
      this.socket = socket;
      this.connecting = false;
      this.emit('connected');
    });

    socket.on('data', (chunk) => {
      this.buffer += chunk.toString();
      this.flushBuffer();
    });

    socket.on('error', (error) => {
      this.connecting = false;
      this.emit('error', error);
      if (!socket.destroyed) {
        socket.destroy();
      }
    });

    socket.on('close', () => {
      if (this.socket === socket) {
        this.socket = undefined;
      }
      this.connecting = false;
      this.emit('close');
      this.scheduleReconnect();
    });
    return true;
  }

  private flushBuffer(): void {
    let newlineIndex = this.buffer.indexOf('\n');
    while (newlineIndex >= 0) {
      const raw = this.buffer.slice(0, newlineIndex).trim();
      this.buffer = this.buffer.slice(newlineIndex + 1);
      if (raw.length > 0) {
        this.handleMessage(raw);
      }
      newlineIndex = this.buffer.indexOf('\n');
    }
  }

  private handleMessage(raw: string): void {
    try {
      const message = JSON.parse(raw) as PendingMessage;
      if (message.type) {
        this.emit(message.type, message);
      }
      this.emit('message', message);
    } catch (error) {
      return;
    }
  }

  private waitForResponse(timeoutMs: number): Promise<PendingMessage | null> {
    return new Promise((resolve) => {
      let settled = false;
      const cleanup = () => {
        if (settled) {
          return;
        }
        settled = true;
        this.off('message', onMessage);
        this.off('error', onError);
        this.off('close', onClose);
        if (timer) {
          clearTimeout(timer);
        }
      };
      const onMessage = (message: PendingMessage) => {
        cleanup();
        resolve(message);
      };
      const onError = () => {
        cleanup();
        resolve(null);
      };
      const onClose = () => {
        cleanup();
        resolve(null);
      };
      const timer = timeoutMs > 0
        ? setTimeout(() => {
          cleanup();
          resolve(null);
        }, timeoutMs)
        : undefined;
      this.once('message', onMessage);
      this.once('error', onError);
      this.once('close', onClose);
    });
  }

  private startWorldProcess(): boolean {
    if (!this.shouldAutostart()) {
      return false;
    }
    if (this.process && !this.process.killed) {
      return false;
    }

    const binaryPath = this.getEngineBinaryPath();
    const args = [String(this.getPort())];
    this.process = spawn(binaryPath, args, { stdio: 'inherit' });
    const child = this.process;
    child.on('exit', (code, signal) => {
      if (this.process === child) {
        this.process = undefined;
      }
      this.emit('exit', { code, signal });
    });
    return true;
  }

  private scheduleReconnect(): void {
    const delay = this.getReconnectDelayMs();
    setTimeout(() => this.connect(), delay);
  }

  private getPort(): number {
    return this.getBasePort() + this.options.roomId;
  }

  private getBasePort(): number {
    const raw = Number(process.env.WORLD_SERVER_BASE_PORT ?? '5000');
    return Number.isFinite(raw) ? raw : 5000;
  }

  private getHost(): string {
    return process.env.WORLD_SERVER_HOST ?? '127.0.0.1';
  }

  private getReconnectDelayMs(): number {
    const raw = Number(process.env.WORLD_SERVER_RETRY_MS ?? '2000');
    return Number.isFinite(raw) ? raw : 2000;
  }

  private shouldAutostart(): boolean {
    return process.env.WORLD_SERVER_AUTOSTART !== 'false';
  }

  private getEngineBinaryPath(): string {
    return (
      process.env.WORLD_SERVER_BINARY ??
      path.resolve(__dirname, '../../../Engine/out/build/x64-Debug/engine_server.exe')
    );
  }
}
