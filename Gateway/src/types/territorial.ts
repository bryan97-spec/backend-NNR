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

export type PlayerNoMessage = {
  type: 'player_no';
  playerNo: number;
};

export type InitStartMessage = {
  type: 'init_start';
};

export type PlayerInfo = {
  playerNo: number;
  playerName: string;
};

export type InitPlayersMessage = {
  type: 'init_players';
  gamePlayers: PlayerInfo[];
};

export type GameStartMessage = {
  type: 'game_start';
};

export type RoomPlayersMessage = {
  type: 'room_players';
  roomPlayers: PlayerInfo[];
  gamePlayers: PlayerInfo[];
};

export type ArmiesMessage = {
  type: 'armies';
  armies: number[];
};

export type TickActionsMessage = {
  type: 'tick';
  actions: unknown[];
};

export type PlayerCaption = {
  playerName: string;
  armySize: number;
  size: number;
  x: number;
  y: number;
};

export type PlayerCaptionMessage = {
  type: 'player_caption';
  captions: PlayerCaption[];
};

export type DefeatedMessage = {
  type: 'defeated';
  defeated: number[];
};

export type EnterWorldOkMessage = {
  type: 'enter_world_ok';
  roomId: number;
  roomState: number;
};

export type WorldTickMessage = {
  type: 'world';
  state: unknown;
};

export type ClientToServerWsMessage =
  | EnterWorldClientMessage
  | ActionMessage
  | InitPlayerMessage
  | Record<string, unknown>;

export type ServerToClientWsMessage =
  | EnterWorldOkMessage
  | WorldTickMessage
  | PlayerNoMessage
  | InitStartMessage
  | InitPlayersMessage
  | GameStartMessage
  | RoomPlayersMessage
  | ArmiesMessage
  | TickActionsMessage
  | PlayerCaptionMessage
  | DefeatedMessage;
