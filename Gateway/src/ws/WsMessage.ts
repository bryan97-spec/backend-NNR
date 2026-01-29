/* ============================================================
 * WebSocket Message Types
 * ============================================================ */

export enum WsMessageTypes {
  /* ----------------------------
   * SERVER -> CLIENT (100–199)
   * ---------------------------- */
  ROOM_PLAYERS = 100,
  INIT_PLAYERS = 101,
  TICK = 102,

  /* ----------------------------
   * CLIENT -> SERVER (200–299)
   * ---------------------------- */
  ACTION = 200,
  INIT_PLAYER = 201,
  GET_READY = 202
}

/* ============================================================
 * Shared Models
 * ============================================================ */

export type Player = {
  playerNo: number;
  displayName: string;
  ready: Boolean;
};

export type PlayerCaption = {
  playerName: string;
  armySize: number;
  size: number;
  x: number;
  y: number;
};
 
/* ============================================================
 * CLIENT -> SERVER
 * ============================================================ */

export type ClientActionMessage = {
  type: WsMessageTypes.ACTION;
  action_type: 1 | 2 | 3; // 1: attack, 2: send, 3: other
  to_player: number;
  amount: number; // double
};

export type ClientInitPlayerMessage = {
  type: WsMessageTypes.INIT_PLAYER;
  initX: number;
  initY: number;
};

export type ClientReadyMessage = {
  type: WsMessageTypes.GET_READY;
}

export type ClientMessage =
  | ClientReadyMessage
  | ClientActionMessage
  | ClientInitPlayerMessage;

/* ============================================================
 * SERVER -> CLIENT
 * ============================================================ */

export type ServerActionVector = {
  from_player: number;
  to_player: number;
  repeat?: number;
}

/**
 * All players in the room
 */
export type ServerRoomPlayersMessage = {
  type: WsMessageTypes.ROOM_PLAYERS;
  roomPlayers: Player[];
  gamePlayers: Player[];
};

/**
 * Init players
 */
export type ServerInitPlayersMessage = {
  type: WsMessageTypes.INIT_PLAYERS;
  gamePlayers: Player[];
};

/**
 * Tick (authoritative world update)
 */
export type ServerTickMessage = {
  type: WsMessageTypes;
  tick_id: number;
  action_vectors: ServerActionVector[];        // action vectors
  armies: number[];          // armies per playerNo
  captions: PlayerCaption[];
  defeated?: number[];        // defeated playerNos (this tick)
};

export type ServerMessage =
  | ServerRoomPlayersMessage
  | ServerInitPlayersMessage
  | ServerTickMessage;
