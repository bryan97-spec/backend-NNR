import { AppContext } from '../appContext';
import { IpcClient } from '../ipc/IpcClient';
import { WorldState } from './WorldState';
import { WsMessageTypes, type ClientMessage, type ServerMessage } from '../ws/WsMessage';
import { WorldMessages } from './WorldMessages';

export type Player = {
  id: number;
  startX: number;
  startY: number;
};

export type PlayerAction = {
  fromPlayer: number;
  toPlayer: number;
  amount: number;
  actionType: number;
  tick: number;
  from: { x: number; y: number };
  to: { x: number; y: number };
};

export type LabelPos = {
  tileIndex: number;
  size: number;
};

export class WorldBridge {
  private readonly ipc: IpcClient;

  public world_state: WorldState = WorldState.Invalid;
  public 

  constructor(private readonly roomId: number) {
    this.ipc = new IpcClient({ roomId });
    // this.ipc.on('tick', (message) => {
    //   const state = typeof message === 'object' && message !== null && 'state' in message
    //     ? (message as { state: unknown }).state
    //     : message;
    //   const payload: ServerMessage = {
    //     type: WsMessageTypes.,
    //     payload: {
    //       world: {
    //         state,
    //       },
    //     },
    //   };
    //   AppContext.roomManager
    //     .get(this.roomId)
    //     ?.broadcast(payload);
    // });
  }

  // handlePlayerInput(userId: string, input: PackedTickPayload): void {
  //   void this.ipc.sendAsync({ type: WorldMessages.TICK_INPUT, userId, input });
  // }

  enterWorld(userId: string): void {
    void this.ipc.sendAsync({ type: WorldMessages.ENTER_WORLD, userId });
  }

  async getWorldState(): Promise<WorldState> {
    const res = await this.ipc.sendAsync({
      type: WorldMessages.GET_WORLD_STATE
    });
    return readWorldState(res);
  }

  async startWorld(): Promise<WorldState> {
    const res = await this.ipc.sendAsync({
      type: WorldMessages.START_WORLD
    });
    return readWorldState(res);
  }

  async stopWorld(): Promise<boolean> {
    // const res = await this.ipc.sendAsync({
    //   type: WorldMessages.STOP_WORLD
    // });
    // return typeof res === 'object' && res !== null && 'ok' in res
    //   ? Boolean((res as { ok: unknown }).ok)
    //   156 x 13
    //   Do you want to install the recommended 'C/C++ Extension Pack' extension from Microsoft for the C++ language?
    //   : false;

    return true;
  }

  async initPlayers(players: Player[]): Promise<{ ok: boolean; count: number }> {
    // const res = await this.ipc.sendAsync({
    //   type: WorldMessages.INIT_PLAYERS,
    //   players
    // });
    // if (typeof res !== 'object' || res === null) {
    //   return { ok: false, count: 0 };
    // }
    // const count =
    //   'count' in res && typeof (res as { count: unknown }).count === 'number'
    //     ? (res as { count: number }).count
    //     : 0;
    // const ok =
    //   'ok' in res ? Boolean((res as { ok: unknown }).ok) : false;
    // return { ok, count };

    return {ok: true, count: 1}
  }

  async getNeighbours(playerNo: number): Promise<number[]> {
    const res = await this.ipc.sendAsync({
      type: WorldMessages.GET_NEIGHBOURS,
      playerNo
    });
    return extractNumberArray(res, 'neighbours');
  }

  async getOwner(x: number, y: number): Promise<number | null> {
    // const res = await this.ipc.sendAsync({
    //   type: WorldMessages.GET_OWNER,
    //   x,
    //   y
    // });
    // if (typeof res !== 'object' || res === null) return null;
    // return 'owner' in res && typeof (res as { owner: unknown }).owner === 'number'
    //   ? (res as { owner: number }).owner
    //   : null;

    return;
  }

  async consumeBoundaryPlayerActions(): Promise<PlayerAction[]> {
    const res = await this.ipc.sendAsync({
      type: WorldMessages.CONSUME_BOUNDARY_PLAYER_ACTIONS
    });
    const rawActions = extractArray(res, 'actions');
    return rawActions.map(normalizePlayerAction);
  }

  async addActions(actions: PlayerAction[]): Promise<{ ok: boolean; count: number }> {
    // const payloadActions = actions.map(serializePlayerAction);
    // const res = await this.ipc.sendAsync({
    //   type: WorldMessages.ADD_ACTIONS,
    //   actions: payloadActions
    // });
    // if (typeof res !== 'object' || res === null) {
    //   return { ok: false, count: 0 };
    // }
    // const count =
    //   'count' in res && typeof (res as { count: unknown }).count === 'number'
    //     ? (res as { count: number }).count
    //     : 0;
    // const ok =
    //   'ok' in res ? Boolean((res as { ok: unknown }).ok) : false;
    return { ok: true, count: 1 };
  }

  async getLabelPosSnapshotCopy(): Promise<LabelPos[]> {
    const res = await this.ipc.sendAsync({
      type: WorldMessages.GET_LABEL_POS_SNAPSHOT
    });
    const rawPositions = extractArray(res, 'positions');
    return rawPositions.map((entry) => ({
      tileIndex: readNumber(entry, ['tileIndex']),
      size: readNumber(entry, ['size'])
    }));
  }

  async getTerritoriesSnapshotCopy(): Promise<number[]> {
    const res = await this.ipc.sendAsync({
      type: WorldMessages.GET_TERRITORIES_SNAPSHOT
    });
    return extractNumberArray(res, 'territories');
  }

  async getArmiesAvailableSnapshotCopy(): Promise<number[]> {
    const res = await this.ipc.sendAsync({
      type: WorldMessages.GET_ARMIES_AVAILABLE_SNAPSHOT
    });
    return extractNumberArray(res, 'armies');
  }

  async getDefeated(): Promise<number[]> {
    const res = await this.ipc.sendAsync({
      type: WorldMessages.GET_DEFEATED
    });
    return extractNumberArray(res, 'defeated');
  }

  async getWorldSnapshotCopy(): Promise<number[]> {
    const res = await this.ipc.sendAsync({
      type: WorldMessages.GET_WORLD_SNAPSHOT
    });
    return extractNumberArray(res, 'world');
  }

  async restart(): Promise<void> {
    await this.ipc.restartAsync();
  }
}

const extractArray = (value: unknown, key: string): unknown[] => {
  if (typeof value !== 'object' || value === null) return [];
  const record = value as Record<string, unknown>;
  const maybe = record[key];
  return Array.isArray(maybe) ? maybe : [];
};

const extractNumberArray = (value: unknown, key: string): number[] => {
  return extractArray(value, key).filter((entry): entry is number => typeof entry === 'number');
};

const readNumber = (value: unknown, keys: string[]): number => {
  if (typeof value !== 'object' || value === null) return 0;
  const record = value as Record<string, unknown>;
  for (const key of keys) {
    const candidate = record[key];
    if (typeof candidate === 'number') return candidate;
  }
  return 0;
};

const normalizePlayerAction = (value: unknown): PlayerAction => {
  if (typeof value !== 'object' || value === null) {
    return {
      fromPlayer: 0,
      toPlayer: 0,
      amount: 0,
      actionType: 0,
      tick: 0,
      from: { x: 0, y: 0 },
      to: { x: 0, y: 0 }
    };
  }
  const record = value as Record<string, unknown>;
  const fromSection =
    typeof record.from === 'object' && record.from !== null
      ? (record.from as Record<string, unknown>)
      : record;
  const toSection =
    typeof record.to === 'object' && record.to !== null
      ? (record.to as Record<string, unknown>)
      : record;
  return {
    fromPlayer: readNumber(record, ['from_player', 'fromPlayer', 'from']),
    toPlayer: readNumber(record, ['to_player', 'toPlayer', 'to']),
    amount: readNumber(record, ['amount']),
    actionType: readNumber(record, ['action_type', 'actionType', 'type']),
    tick: readNumber(record, ['tick']),
    from: {
      x: readNumber(fromSection, ['x', 'from_x', 'fromX']),
      y: readNumber(fromSection, ['y', 'from_y', 'fromY'])
    },
    to: {
      x: readNumber(toSection, ['x', 'to_x', 'toX']),
      y: readNumber(toSection, ['y', 'to_y', 'toY'])
    }
  };
};

const serializePlayerAction = (action: PlayerAction): Record<string, unknown> => {
  return {
    from_player: action.fromPlayer,
    to_player: action.toPlayer,
    amount: action.amount,
    action_type: action.actionType,
    tick: action.tick,
    from: { x: action.from.x, y: action.from.y },
    to: { x: action.to.x, y: action.to.y }
  };
};

const readWorldState = (value: unknown): WorldState => {
  if (typeof value !== 'object' || value === null) return WorldState.Invalid;
  const record = value as Record<string, unknown>;
  return typeof record.state === 'number'
    ? (record.state as WorldState)
    : WorldState.Invalid;
};
