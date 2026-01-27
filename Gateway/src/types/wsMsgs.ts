export type EnterWorldClientMessage = {
  type: 'enter_world';
};

export type ActionMessage = {
  type: 'action';
  actionType: 1 | 2 | 3;
  fromPlayer: number;
  toPlayer: number;
  amount: number;
};

export type InitPlayerMessage = {
  type: 'init_player';
  initX: number;
  initY: number;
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
  // identity / lifecycle
  playerNo?: PlayerNoPayload;
  initPlayers?: InitPlayersPayload;
  roomPlayers?: RoomPlayersPayload;

  // game state
  armies?: ArmiesPayload;
  actions?: TickActionsPayload;
  captions?: PlayerCaptionPayload;
  defeated?: DefeatedPayload;

  // optional flags
  gameStart?: boolean;
};


export type ServerTickPayload = {
  // room / session
  enterWorldOk?: {
    roomId: number;
    roomState: number;
  };

  // tick-based simulation
  tick?: TickPayload;

  // world snapshot (non-tick / debug / sync)
  world?: {
    state: unknown;
  };

  // errors / system messages (future-safe)
  error?: {
    code: string;
    message: string;
  };
};

export type ClientToServerTickMessage = {
  type: 'tick';
  payload: TickPayload;
};

export type ServerToClientTickMessage = {
  type: 'server';
  payload: ServerTickPayload;
};


