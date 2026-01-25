import { RoomManager } from './services/RoomService';
import { SessionManager } from './auth/SessionManager';
import { WebSocketHub } from './ws/WebSocketHub';

export const AppContext = {
  roomManager: new RoomManager(),
  sessionManager: new SessionManager(),
  wsHub: new WebSocketHub()
};
