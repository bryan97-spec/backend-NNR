import { Room } from './Room';

export class RoomManager {
  private readonly rooms = new Map<number, Room>();

  getOrCreate(id: number): Room {
    let room = this.rooms.get(id);
    if (!room) {
      room = new Room(id);
      this.rooms.set(id, room);
    }
    return room;
  }

  get(id: number): Room | undefined {
    return this.rooms.get(id);
  }

  ensureRooms(roomIds: number[]): void {
    roomIds.forEach((roomId) => this.getOrCreate(roomId));
  }

  restartWorldForRoom(id: number): void {
    const room = this.getOrCreate(id);
    room.restartWorld();
  }

  destroy(id: number): void {
    this.rooms.delete(id);
  }
}
