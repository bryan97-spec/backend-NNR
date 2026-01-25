import { UserEntity } from "./database";

export class User {
  private static readonly roomIdByUser = new Map<string, number>();
  private roomId?: number;

  constructor(private readonly entity: UserEntity) {}

  static getRoomId(userId: string): number | undefined {
    return User.roomIdByUser.get(userId);
  }

  get id() {
    return this.entity.id;
  }

  get roomId(): number | undefined {
    return this.roomId ?? User.roomIdByUser.get(this.entity.user_name);
  }

  setRoomId(roomId: number): void {
    this.roomId = roomId;
    User.roomIdByUser.set(this.entity.user_name, roomId);
  }

  isAdmin(): boolean {
    return this.entity.role === 'admin';
  }

  async rename(name: string) {
    this.entity.display_name = name;
    await this.entity.save();
  }
}
