import { Room } from '../rooms/Room';
import { RoomEntity, RoomState } from '../models/database';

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

  async getAllEndedRooms(): Promise<RoomEntity[]> {
    const rooms = await RoomEntity.findAll({
      attributes: ['id'],
      where: {
        state: RoomState.ended
      }
    });

    return rooms;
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
