import { AppContext } from '../appContext';
import { IpcClient } from '../ipc/IpcClient';
import { WorldState } from './WorldState';
import type { ServerToClientTickMessage, TickPayload } from '../types/wsMsgs';

export class WorldBridge {
  private readonly ipc: IpcClient;

  constructor(private readonly roomId: number) {
    this.ipc = new IpcClient({ roomId });
    this.ipc.on('tick', (message) => {
      const state = typeof message === 'object' && message !== null && 'state' in message
        ? (message as { state: unknown }).state
        : message;
      const payload: ServerToClientTickMessage = {
        type: 'server',
        payload: {
          world: {
            state,
          },
        },
      };
      AppContext.roomManager
        .get(this.roomId)
        ?.broadcast(payload);
    });
  }

  handlePlayerInput(userId: string, input: TickPayload): void {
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
