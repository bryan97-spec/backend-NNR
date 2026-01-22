import { AppContext } from '../appContext';
import { IpcClient } from '../ipc/IpcClient';

export class WorldBridge {
  private readonly ipc: IpcClient;

  constructor(private readonly roomId: number) {
    this.ipc = new IpcClient({ roomId });
    this.ipc.on('tick', (message) => {
      const state = typeof message === 'object' && message !== null && 'state' in message
        ? (message as { state: unknown }).state
        : message;
      AppContext.roomManager
        .get(this.roomId)
        ?.broadcast({ type: 'world', state });
    });
  }

  handlePlayerInput(userId: string, input: unknown): void {
    this.ipc.send({ type: 'input', userId, input });
  }

  restart(): void {
    this.ipc.restart();
  }
}
