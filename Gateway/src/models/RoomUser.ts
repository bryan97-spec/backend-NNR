import { RoomUserEntity } from "./database";

export class RoomUser {
  constructor(private readonly entity: RoomUserEntity) {}

  get roomId() {
    return this.entity.room_id;
  }

  get userName() {
    return this.entity.user_name;
  }
}
