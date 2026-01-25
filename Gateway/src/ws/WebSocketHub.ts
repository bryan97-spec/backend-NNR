import type { IncomingMessage } from 'http';
import type WebSocket from 'ws';
import { AppContext } from '../appContext';
import type { WsSessionPayload } from '../auth/SessionManager';
import { User } from '../models/User';
import { UserEntity } from '../models/database';
import { WsCloseCode } from './WsCloseCode';

type WebSocketWithSession = WebSocket & {
  session?: WsSessionPayload;
};

export class WebSocketHub {
  async handleConnection(ws: WebSocket, request: IncomingMessage): Promise<void> {
    const token = this.getToken(request);
    if (!token) {
      ws.close(WsCloseCode.POLICY_VIOLATION, 'Missing token');
      return;
    }

    try {
      // 1️⃣ Verify token
      const session = AppContext.sessionManager.verifyWsToken(token);

      // 2️⃣ Load user entity
      const userEntity = await UserEntity.findOne({
        where: { user_name: session.user_name }
      });

      if (!userEntity) {
        ws.close(WsCloseCode.POLICY_VIOLATION, 'User not found');
        return;
      }

      // 3️⃣ Create domain model & load room
      const user = new User(userEntity);
      await user.loadRoom();

      if (!user.roomId) {
        ws.close(WsCloseCode.POLICY_VIOLATION, 'User is not in a room');
        return;
      }

      // 4️⃣ Resolve room
      const room = AppContext.roomManager.get(user.roomId);
      if (!room) {
        ws.close(WsCloseCode.POLICY_VIOLATION, 'Room not found');
        return;
      }

      // 5️⃣ Attach session to socket
      (ws as WebSocketWithSession).session = {
        user_name: user.userName,
        roomId: user.roomId
      };

      // 6️⃣ Attach socket to room
      room.attachSocket(user.userName, ws);
    } catch (error) {
      ws.close(WsCloseCode.POLICY_VIOLATION, 'Invalid token');
    }
  }

  private getToken(request: IncomingMessage): string | null {
    const url = new URL(request.url ?? '', 'http://localhost');
    return url.searchParams.get('token');
  }
}
