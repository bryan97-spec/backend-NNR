import { ServerTickMessage } from "../ws/WsMessage";

const MAX_TICKS = 300;

type TickBufferEntry = ServerTickMessage;

export class TickRingBuffer {
  private buffer: Array<ServerTickMessage | null>;
  private size: number;
  private index = 0;

  constructor(size: number) {
    this.size = size;
    this.buffer = new Array(size).fill(null);
  }

  push(tick: ServerTickMessage) {
    this.buffer[this.index] = tick;
    this.index = (this.index + 1) % this.size;
  }

  getLast(n: number): ServerTickMessage[] {
    const result: ServerTickMessage[] = [];
    for (let i = 0; i < n; i++) {
      const idx = (this.index - 1 - i + this.size) % this.size;
      const t = this.buffer[idx];
      if (t) result.push(t);
    }
    return result.reverse();
  }

  getByTickId(tickId: number): ServerTickMessage | undefined {
    return this.buffer.find(t => t?.tick_id === tickId);
  }
}
