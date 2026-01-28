import { randomBytes } from 'crypto';
import { EventEmitter, once } from 'events';
import net from 'net';
import path from 'path';
import { spawn, ChildProcessWithoutNullStreams } from 'child_process';

const TIMEOUT_MS = 3000;
export type IpcClientOptions = {
  roomId: number;
};

export type PendingMessage = {
  type: number;
  requestId?: string;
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

    // fire-and-forget autoconnect
    void this.connectAsync();
  }

  /* ------------------------------------------------------------------
   * Public async API
   * ------------------------------------------------------------------ */

  async connectAsync(): Promise<boolean> {
    if (this.connecting) return false;
    if (this.socket && !this.socket.destroyed) return true;

    this.connecting = true;
    this.startWorldProcess();

    return new Promise((resolve) => {
      const socket = net.connect(
        { host: this.getHost(), port: this.getPort() },
        () => {
          this.socket = socket;
          this.connecting = false;
          this.emit('connected');
          resolve(true);
        }
      );

      socket.on('data', (chunk) => {
        this.buffer += chunk.toString();
        this.flushBuffer();
      });

      socket.on('error', (error) => {
        this.connecting = false;
        this.emit('error', error);
        if (!socket.destroyed) socket.destroy();
        resolve(false);
      });

      socket.on('close', () => {
        if (this.socket === socket) {
          this.socket = undefined;
        }
        this.connecting = false;
        this.emit('close');
        this.scheduleReconnect();
      });
    });
  }

  async restartAsync(): Promise<boolean> {
    await this.stopAsync();
    return this.connectAsync();
  }

  async stopAsync(): Promise<void> {
    if (this.socket && !this.socket.destroyed) {
      this.socket.destroy();
      this.socket = undefined;
    }

    if (this.process && !this.process.killed) {
      const child = this.process;
      child.kill();
      await once(child, 'exit');
      this.process = undefined;
    }
  }

  /**
   * Send a request and await the correlated response
   */
  async sendAsync<T extends PendingMessage>(
    payload: PendingMessage,
    timeoutMs = TIMEOUT_MS
  ): Promise<T | null> {
    if (!this.socket || this.socket.destroyed) {
      return null;
    }

    const requestId = this.createRequestId();
    payload.requestId = requestId;

    const responsePromise = this.waitForResponseById<T>(requestId, timeoutMs);
    this.socket.write(`${JSON.stringify(payload)}\n`);
    return responsePromise;
  }

  /* ------------------------------------------------------------------
   * Incoming message handling
   * ------------------------------------------------------------------ */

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
        this.emit(message.type.toString(), message);
      }

      this.emit('message', message);
    } catch {
      // ignore malformed payloads
    }
  }

  private createRequestId(): string {
    const bytes = randomBytes(16);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = bytes.toString('hex');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(
      12,
      16
    )}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
  }

  private waitForResponseById<T>(
    requestId: string,
    timeoutMs: number
  ): Promise<T | null> {
    return new Promise((resolve) => {
      let settled = false;

      const cleanup = () => {
        if (settled) return;
        settled = true;
        this.off('message', onMessage);
        this.off('error', onError);
        this.off('close', onClose);
        if (timer) clearTimeout(timer);
      };

      const onMessage = (message: PendingMessage) => {
        if (message.requestId !== requestId) return;
        cleanup();
        resolve(message as T);
      };

      const onError = () => {
        cleanup();
        resolve(null);
      };

      const onClose = () => {
        cleanup();
        resolve(null);
      };

      const timer =
        timeoutMs > 0
          ? setTimeout(() => {
              cleanup();
              resolve(null);
            }, timeoutMs)
          : undefined;

      this.on('message', onMessage);
      this.once('error', onError);
      this.once('close', onClose);
    });
  }

  /* ------------------------------------------------------------------
   * Child process management
   * ------------------------------------------------------------------ */

  private startWorldProcess(): boolean {
    if (!this.shouldAutostart()) return false;
    if (this.process && !this.process.killed) return false;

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
    setTimeout(() => {
      void this.connectAsync();
    }, delay);
  }

  /* ------------------------------------------------------------------
   * Configuration helpers
   * ------------------------------------------------------------------ */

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
      path.resolve(
        __dirname,
        '../../../Engine/out/build/x64-Debug/engine_server.exe'
      )
    );
  }
}
