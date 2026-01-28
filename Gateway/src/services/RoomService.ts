import { Room } from '../models/Room';
import { RoomEntity, RoomState } from '../models/database';

export class RoomManager {
  private readonly rooms = new Map<number, Room>();

  /**
   * @param roomId Room id
   * @returns Room instance
   * @Attention Room instance is recreated again, losing the data of the old room
   */
  async createRoom(roomId: number): Promise<Room> {
    if (this.get(roomId)) {
      this.destroy(roomId);
    }

    const room = await Room.load(roomId);
    if (!room) {
      throw new Error(`Room ${roomId} not found`);
    }
    this.rooms.set(roomId, room);
    return room;
  }

  /**
   * 
   * @returns started Rooms
   */
  async forceStartAllRooms(): Promise<Room[]> {
    const rooms = await Room.getAllRooms();
    rooms.map(room => this.rooms.set(room.id(), room));
    return rooms;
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

  get(roomId: number): Room | undefined {
    return this.rooms.get(roomId);
  }

  async ensureRooms(roomIds: number[]): Promise<void> {
    await Promise.all(roomIds.map((roomId) => this.createRoom(roomId)));
  }

  async restartWorldForRoom(id: number): Promise<void> {
    const room = await this.createRoom(id);
    room.restartWorld();
  }

  destroy(roomId: number): void {
    this.rooms.delete(roomId);
  }
}
