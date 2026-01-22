export type WebSocketStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

export type WebSocketFormState = {
  urlOverride: string;
  roomId: string;
  roomIds: string;
};
