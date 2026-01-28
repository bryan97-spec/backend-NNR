import { AppContext } from '../appContext';
import { IpcClient } from '../ipc/IpcClient';
import { WorldState } from './WorldState';
import type { PackedTickPayload, ServerToClientTickMessage } from '../ws/WsMessage';
import { WorldMessages } from './WorldMessages';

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

  handlePlayerInput(userId: string, input: PackedTickPayload): void {
    void this.ipc.sendAsync({ type: WorldMessages.TICK_INPUT, userId, input });
  }

  enterWorld(userId: string): void {
    void this.ipc.sendAsync({ type: WorldMessages.ENTER_WORLD, userId });
  }

  async getWorldState(): Promise<WorldState> {
    const res = await this.ipc.sendAsync({
      type: WorldMessages.GET_WORLD_STATE
    });
    return typeof res === 'object' && res !== null && 'state' in res
      ? (res as { state: WorldState }).state
      : WorldState.Invalid;
  }

  restart(): void {
    void this.ipc.restartAsync();
  }
}
