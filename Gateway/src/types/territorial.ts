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

export type PlayerNoPayload = {
  type: 'player_no';
  playerNo: number;
};

export type InitStartPayload = {
  type: 'init_start';
};

export type InitPlayersPayload = {
  type: 'init_players';
  gamePlayers: PlayerInfo[];
};

export type GameStartPayload = {
  type: 'game_start';
};

export type RoomPlayersPayload = {
  type: 'room_players';
  roomPlayers: PlayerInfo[];
  gamePlayers: PlayerInfo[];
};

export type ArmiesPayload = {
  type: 'armies';
  armies: number[];
};

export type TickActionsPayload = {
  type: 'actions';
  actions: unknown[];
};

export type PlayerCaption = {
  playerName: string;
  armySize: number;
  size: number;
  x: number;
  y: number;
};

export type PlayerCaptionPayload = {
  type: 'player_caption';
  captions: PlayerCaption[];
};

export type DefeatedPayload = {
  type: 'defeated';
  defeated: number[];
};

export type TickPayload =
  | PlayerNoPayload
  | InitStartPayload
  | InitPlayersPayload
  | GameStartPayload
  | RoomPlayersPayload
  | ArmiesPayload
  | TickActionsPayload
  | PlayerCaptionPayload
  | DefeatedPayload;

export type TickMessage = {
  type: 'tick';
  payload: TickPayload;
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
  | TickMessage;
