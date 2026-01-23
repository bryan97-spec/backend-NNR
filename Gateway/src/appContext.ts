import { RoomManager } from './services/RoomManager';
import { SessionManager } from './auth/SessionManager';
import { WebSocketHub } from './ws/WebSocketHub';

export const AppContext = {
  roomManager: new RoomManager(),
  sessionManager: new SessionManager(),
  wsHub: new WebSocketHub()
};
