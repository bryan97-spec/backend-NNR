import type { IncomingMessage } from 'http';
import type WebSocket from 'ws';
import { AppContext } from '../appContext';
import type { WsSessionPayload } from '../auth/SessionManager';
import { User } from '../models/User';
import { UserEntity } from '../models/database';
import { WsCloseCode } from './WsCloseCode';
import { WsMessageTypes, ClientMessage,
  ClientActionMessage,
  ClientInitPlayerMessage, 
  ClientReadyMessage} from './WsMessage';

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
      const session = AppContext.sessionManager.verifyWsToken(token);

      const userEntity = await UserEntity.findOne({
        where: { user_name: session.user_name }
      });

      if (!userEntity) {
        ws.close(WsCloseCode.POLICY_VIOLATION, 'User not found');
        return;
      }

      const user = new User(userEntity);
      await user.loadRoom();

      if (!user.roomId) {
        ws.close(WsCloseCode.POLICY_VIOLATION, 'User is not in a room');
        return;
      }

      const room = AppContext.roomManager.get(user.roomId);
      if (!room) {
        ws.close(WsCloseCode.POLICY_VIOLATION, 'Room not found');
        return;
      }

      // Attach session
      const socket = ws as WebSocketWithSession;
      socket.session = {
        user_name: user.userName,
        roomId: user.roomId
      };

      // Attach socket to room
      room.addPlayer(user.userName, socket);

      // Handle incoming messages
      socket.on('message', (data) => {
        this.handleClientMessage(socket, data.toString());
      });

    } catch {
      ws.close(WsCloseCode.POLICY_VIOLATION, 'Invalid token');
    }
  }

  /* ============================================================
   * Message handling
   * ============================================================ */

  private handleClientMessage(
    ws: WebSocketWithSession,
    raw: string
  ): void {
    if (!ws.session) return;

    let msg: ClientMessage;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }

    const room = AppContext.roomManager.get(ws.session.roomId);
    if (!room) return;

    switch (msg.type) {
      case WsMessageTypes.GET_READY: {
        // const m = msg as ClientReadyMessage;
        room.readyPlayer(ws.session.user_name);
        break;
      }
      case WsMessageTypes.ACTION: {
        const m = msg as ClientActionMessage;

        // room.handleAction({
        //   fromUser: ws.session.user_name,
        //   actionType: m.actionType,
        //   toPlayer: m.toPlayer,
        //   amount: m.amount
        // });
        break;
      }

      case WsMessageTypes.INIT_PLAYER: {
        const m = msg as ClientInitPlayerMessage;

        // room.initPlayer(
        //   ws.session.user_name,
        //   m.initX,
        //   m.initY
        // );
        break;
      }

      default:
        // Unknown / unsupported message
        break;
    }
  }

  private getToken(request: IncomingMessage): string | null {
    const url = new URL(request.url ?? '', 'http://localhost');
    return url.searchParams.get('token');
  }
}
