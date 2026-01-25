import { Room, CreateRoomParams, Room } from '../models/Room';

export class RoomManager {
  private readonly rooms = new Map<string, Room>();

  /**
   * @param params CreateRoomParams
   * @returns Room instance
   * @Attention Room instance is recreated again, losing the data of the old room
   */
  async createRoom(params: CreateRoomParams): Promise<Room> {
    // remove same name's room from runtime object
    if (this.get(params.name) == undefined) {
      this.destroy(params.name);      
    } 

    // create room again
    let room = await Room.create(params);
    this.rooms.set(params.name, room);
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

  get(room_name: string): Room | undefined {
    return this.rooms.get(room_name);
  }

  ensureRooms(roomIds: number[]): void {
    roomIds.forEach((roomId) => this.createRoom(roomId));
  }

  restartWorldForRoom(id: number): void {
    const room = this.createRoom(id);
    room.restartWorld();
  }

  destroy(room_name: string): void {
    this.rooms.delete(room_name);
  }
}
