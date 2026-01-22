import type { IncomingMessage } from 'http';
import type WebSocket from 'ws';
import { AppContext } from '../appContext';

export class WebSocketHub {
  handleConnection(ws: WebSocket, request: IncomingMessage): void {
    const token = this.getToken(request);
    if (!token) {
      ws.close(1008, 'Missing token');
      return;
    }

    try {
      const session = AppContext.sessionManager.verifyWsToken(token);
      const room = AppContext.roomManager.get(session.roomId);
      if (!room) {
        ws.close(1008, 'Room not found');
        return;
      }
      room.attachSocket(session.userId, ws);
    } catch (error) {
      ws.close(1008, 'Invalid token');
    }
  }

  private getToken(request: IncomingMessage): string | null {
    const url = new URL(request.url ?? '', 'http://localhost');
    return url.searchParams.get('token');
  }
}
