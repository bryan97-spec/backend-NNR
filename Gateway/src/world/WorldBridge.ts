import { AppContext } from '../appContext';
import { IpcClient } from '../ipc/IpcClient';
import { WorldState } from './WorldState';
import type { WorldTickMessage } from '../types/territorial';

export class WorldBridge {
  private readonly ipc: IpcClient;

  constructor(private readonly roomId: number) {
    this.ipc = new IpcClient({ roomId });
    this.ipc.on('tick', (message) => {
      const state = typeof message === 'object' && message !== null && 'state' in message
        ? (message as { state: unknown }).state
        : message;
      const payload: WorldTickMessage = { type: 'world', state };
      AppContext.roomManager
        .get(this.roomId)
        ?.broadcast(payload);
    });
  }

  handlePlayerInput(userId: string, input: unknown): void {
    void this.ipc.sendAsync({ type: 'input', userId, input });
  }

  enterWorld(userId: string): void {
    void this.ipc.sendAsync({ type: 'enter_world', userId });
  }

  getWorldState(): WorldState {

    return WorldState.Lobby;
  }

  restart(): void {
    void this.ipc.restartAsync();
  }
}
