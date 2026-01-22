import type WebSocket from 'ws';
import { WorldBridge } from '../world/WorldBridge';
import { WorldState } from '../world/WorldState';

export class Room {
  private readonly players = new Set<string>();
  private readonly sockets = new Map<string, WebSocket>();
  private readonly world: WorldBridge;

  constructor(public readonly id: number) {
    this.world = new WorldBridge(id);
  }

  addPlayer(userId: string): void {
    this.players.add(userId);
  }

  removePlayer(userId: string): void {
    this.players.delete(userId);
  }

  attachSocket(userId: string, ws: WebSocket): void {
    this.sockets.set(userId, ws);

    ws.on('message', (raw) => {
      this.onClientMessage(userId, raw);
    });

    ws.on('close', () => {
      this.sockets.delete(userId);
    });
  }

  broadcast(payload: Record<string, unknown>): void {
    const data = JSON.stringify(payload);
    for (const ws of this.sockets.values()) {
      ws.send(data);
    }
  }

  restartWorld(): void {
    this.world.restart();
  }

  getWorldState(): WorldState {
    return this.world.getWorldState();
  }

  private onClientMessage(userId: string, raw: WebSocket.RawData): void {
    if (!this.players.has(userId)) {
      return;
    }

    try {
      const message = JSON.parse(raw.toString());
      this.world.handlePlayerInput(userId, message);
    } catch (error) {
      return;
    }
  }
}
