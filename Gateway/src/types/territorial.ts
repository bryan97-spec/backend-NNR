export type EnterWorldClientMessage = {
  type: 'enter_world';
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

export type ClientToServerWsMessage = EnterWorldClientMessage | Record<string, unknown>;

export type ServerToClientWsMessage = EnterWorldOkMessage | WorldTickMessage;
