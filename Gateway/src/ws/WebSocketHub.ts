import type { IncomingMessage } from 'http';
import type WebSocket from 'ws';
import { AppContext } from '../appContext';
import type { WsSessionPayload } from '../auth/SessionManager';
import { User } from '../models/User';
import { WsCloseCode } from './WsCloseCode';

type WebSocketWithSession = WebSocket & {
  session?: WsSessionPayload;
};

export class WebSocketHub {
  handleConnection(ws: WebSocket, request: IncomingMessage): void {
    const token = this.getToken(request);
    if (!token) {
      ws.close(WsCloseCode.POLICY_VIOLATION, 'Missing token');
      return;
    }

    try {
      const session = AppContext.sessionManager.verifyWsToken(token);
      const userRoomId = User.getRoomId(session.userId);
      const roomId = typeof userRoomId === 'number' ? userRoomId : session.roomId;
      const room = AppContext.roomManager.get(roomId);
      if (!room) {
        ws.close(WsCloseCode.POLICY_VIOLATION, 'Room not found');
        return;
      }
      (ws as WebSocketWithSession).session = {
        userId: session.userId,
        roomId
      };
      room.attachSocket(session.userId, ws);
    } catch (error) {
      ws.close(WsCloseCode.POLICY_VIOLATION, 'Invalid token');
    }
  }

  private getToken(request: IncomingMessage): string | null {
    const url = new URL(request.url ?? '', 'http://localhost');
    return url.searchParams.get('token');
  }
}
