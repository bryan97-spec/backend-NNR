export enum WsMessageTypes {

  // SERVER => CLIENT
  SERVER_RESPONSE_OK = 100,
  SERVER_RESPONSE_FAIL = 199,

  START_WORLD = 101,
  SERVER_TICK = 102,


  // CLIENT => SERVER
  CLIENT_RESPONSE_OK = 200,
  CLIENT_RESPONSE_FAIL = 299,

  ENTER_WORLD = 201,
  INIT_PLAYER = 202,
  CLIENT_TICK = 203,


}

export type ClientEnterWorldMessage = {
  type: WsMessageTypes.ENTER_WORLD;
};

export type ClientLobbyMessage = {
  type: WsMessageTypes.INIT_PLAYER;
  x: number;
  y: number;
};

export type ClientToServerTickMessage = {
  type: WsMessageTypes.CLIENT_TICK;
  actionType: 1 | 2 | 3;
  toPlayer: number;
  amountPercent: number;  // must check < 100
};

export type StartWorldMessage = {
  type: WsMessageTypes.START_WORLD;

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
  | ClientEnterWorldMessage
  | ClientLobbyMessage;

export type ServerMessage =
  | StartWorldMessage
  | ServerToClientTickMessage;




