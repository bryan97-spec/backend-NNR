import jwt from 'jsonwebtoken';

export type WsSessionPayload = {
  user_name: string;
  roomId: number;
};

export class SessionManager {
  private readonly secret: string;

  constructor() {
    const secret = process.env.WS_SECRET ?? process.env.JWT_SECRET;
    if (!secret) {
      throw new Error('WS_SECRET or JWT_SECRET must be set');
    }
    this.secret = secret;
  }

  issueWsToken(payload: WsSessionPayload): string {
    return jwt.sign(payload, this.secret, { expiresIn: '24h' });
  }

  verifyWsToken(token: string): WsSessionPayload {
    return jwt.verify(token, this.secret) as WsSessionPayload;
  }
}
