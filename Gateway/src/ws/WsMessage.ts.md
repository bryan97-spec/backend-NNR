export enum MessageTypes {
  RESPONSE_OK = 200,
  RESPONSE_FAIL = 400,

  ENTER_WORLD = 11,
  INIT_PLAYER = 12,
  CLIENT_TICK = 13,
  SERVER_TICK = 14
}


/* ============================================================
 * 1. Main Messages
 * ============================================================ */

export type EnterWorldClientMessage = {
  type: MessageTypes.ENTER_WORLD;
};

export type InitPlayerMessage = {
  type: 'init_player';
  initX: number;
  initY: number;
};

export type ActionMessage = {
  type: 'action';
  actionType: 1 | 2 | 3;
  fromPlayer: number;
  toPlayer: number;
  amount: number;
};

export type PlayerInfo = {
  playerNo: number;
  playerName: string;
};

export type PlayerCaption = {
  playerName: string;
  armySize: number;
  size: number;
  x: number;
  y: number;
};

/* ============================================================
 * 2. Tick Payload
 * ============================================================ */

export type PlayerNoPayload = {
  playerNo: number;
};

export type InitPlayersPayload = {
  gamePlayers: PlayerInfo[];
};

export type RoomPlayersPayload = {
  roomPlayers: PlayerInfo[];
  gamePlayers: PlayerInfo[];
};

export type ArmiesPayload = {
  armies: number[];
};

export type TickActionsPayload = {
  actions: unknown[];
};

export type PlayerCaptionPayload = {
  captions: PlayerCaption[];
};

export type DefeatedPayload = {
  defeated: number[];
};

export type TickPayload = {
  playerNo?: PlayerNoPayload;
  initPlayers?: InitPlayersPayload;
  roomPlayers?: RoomPlayersPayload;

  armies?: ArmiesPayload;
  actions?: TickActionsPayload;
  captions?: PlayerCaptionPayload;
  defeated?: DefeatedPayload;

  gameStart?: boolean;
};

/* ============================================================
 * 3. Tick Slot Definition
 * ============================================================ */

export enum TickSlot {
  PlayerNo    = 0,
  InitPlayers = 1,
  RoomPlayers = 2,
  Armies      = 3,
  Actions     = 4,
  Captions    = 5,
  Defeated    = 6,
  GameStart   = 7,
}

/* ============================================================
 * 4. Packed Tick format
 *  - [presenceMask, values[]]
 * ============================================================ */

export type PackedTickPayload = [
  number,     // presence bitmask
  unknown[]   // packed values
];

/* ============================================================
 * 5. TickPayload → PackedTickPayload
 * ============================================================ */

export function packTickPayload(
  tick: TickPayload
): PackedTickPayload {
  let mask = 0;
  const values: unknown[] = [];

  const push = (slot: TickSlot, value: unknown) => {
    mask |= (1 << slot);
    values.push(value);
  };

  if (tick.playerNo)     push(TickSlot.PlayerNo, tick.playerNo);
  if (tick.initPlayers)  push(TickSlot.InitPlayers, tick.initPlayers);
  if (tick.roomPlayers)  push(TickSlot.RoomPlayers, tick.roomPlayers);
  if (tick.armies)       push(TickSlot.Armies, tick.armies);
  if (tick.actions)      push(TickSlot.Actions, tick.actions);
  if (tick.captions)     push(TickSlot.Captions, tick.captions);
  if (tick.defeated)     push(TickSlot.Defeated, tick.defeated);
  if (tick.gameStart)    push(TickSlot.GameStart, true);

  return [mask, values];
}

/* ============================================================
 * 6. PackedTickPayload → TickPayload
 * ============================================================ */

export function unpackTickPayload(
  packed: PackedTickPayload
): TickPayload {
  const [mask, values] = packed;

  const tick: TickPayload = {};
  let index = 0;

  const read = <T>(slot: TickSlot): T | undefined => {
    if ((mask & (1 << slot)) !== 0) {
      return values[index++] as T;
    }
    return undefined;
  };

  tick.playerNo    = read<PlayerNoPayload>(TickSlot.PlayerNo);
  tick.initPlayers = read<InitPlayersPayload>(TickSlot.InitPlayers);
  tick.roomPlayers = read<RoomPlayersPayload>(TickSlot.RoomPlayers);
  tick.armies      = read<ArmiesPayload>(TickSlot.Armies);
  tick.actions     = read<TickActionsPayload>(TickSlot.Actions);
  tick.captions    = read<PlayerCaptionPayload>(TickSlot.Captions);
  tick.defeated    = read<DefeatedPayload>(TickSlot.Defeated);
  tick.gameStart   = read<boolean>(TickSlot.GameStart);

  return tick;
}

/* ============================================================
 * 7. Server Tick Payload
 * ============================================================ */

export type OptimizedServerTickPayload = {
  tick?: PackedTickPayload;

  world?: {
    state: unknown;
  };

  error?: {
    code: string;
    message: string;
  };
};

/* ============================================================
 * 8. Message Wrapper Type
 * ============================================================ */

export type ClientToServerTickMessage = {
  type: 'tick';
  payload: PackedTickPayload;
};

export type ServerToClientTickMessage = {
  type: 'server';
  payload: OptimizedServerTickPayload;
};

export type ClientMessage =
  | ClientToServerTickMessage
  | EnterWorldClientMessage
  | InitPlayerMessage;

export type ServerMessage =
  | ServerToClientTickMessage;
















export enum WsMessageTypes {

  // SERVER => CLIENT
  SERVER_RESPONSE_OK = 100,
  SERVER_RESPONSE_FAIL = 199,

  START_WORLD = 101,
  SERVER_lOBBY_PLAYERS = 102,
  SERVER_TICK = 103,

  SERVER_END_WORLD = 104,

  // CLIENT => SERVER
  CLIENT_RESPONSE_OK = 200,
  CLIENT_RESPONSE_FAIL = 299,

  CHECK_WORLD = 201,
  INIT_PLAYER = 202,
  CLIENT_TICK = 203,


}

export type ServerReponseOk = {
  type: WsMessageTypes.SERVER_RESPONSE_OK;
}

export type ServerReponseFail = {
  type: WsMessageTypes.SERVER_RESPONSE_FAIL;
  requestId: string;
}

export type PlayerPosition = {
  x: number;
  y: number;
}

// outside of the tick
export type ClientCheckWorldMessage = {
  type: WsMessageTypes.CHECK_WORLD;
};

export type ClientInitPlayerMessage = {
  type: WsMessageTypes.INIT_PLAYER;
  payload: PlayerPosition;
};

export type ClientToServerTickMessage = {
  type: WsMessageTypes.CLIENT_TICK;
  actionType: 1 | 2 | 3;
  toPlayer: number;
  amountPercent: number;  // must check < 100
};

export type ServerStartWorldMessage = {
  type: WsMessageTypes.START_WORLD;

}


export type ServerEndWorldMessage = {
  type: WsMessageTypes.SERVER_END_WORLD;

}

export type ServerLobbyPlayersMessage = {
  type: WsMessageTypes.SERVER_lOBBY_PLAYERS;
  payload: PlayerPosition[];
}

export const Check_Amount_Percent = (msg: ClientToServerTickMessage) => {
  if( msg.amountPercent >= 100) {
    return 100;
  }
  return msg.amountPercent;
}


export type ServerToClientTickMessage = {
  type: WsMessageTypes.SERVER_TICK;
}

export type ClientMessage =
  | ClientToServerTickMessage
  | ClientCheckWorldMessage
  | ClientInitPlayerMessage;

export type ServerMessage =
  | ServerStartWorldMessage
  | ServerToClientTickMessage
  | ServerEndWorldMessage;



