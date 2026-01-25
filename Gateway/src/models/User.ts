import { UserEntity, RoomUserEntity } from "./database";
import { RoomUser } from "./RoomUser";

export class User {
    private roomUser?: RoomUser;

    constructor(private readonly entity: UserEntity) { }

    // -------------------------
    // Identity
    // -------------------------
    get id(): number {
        return this.entity.id;
    }

    get userName(): string {
        return this.entity.user_name;
    }

    // -------------------------
    // Room access
    // -------------------------
    get roomId(): number | undefined {
        return this.roomUser?.roomId;
    }

    async loadRoom(): Promise<void> {
        const entity = await RoomUserEntity.findOne({
            where: { user_name: this.entity.user_name }
        });

        this.roomUser = entity ? new RoomUser(entity) : undefined;
    }

    async joinRoom(roomId: number): Promise<void> {
        // 1️⃣ Ensure single room per user
        await RoomUserEntity.destroy({
            where: { user_name: this.entity.user_name }
        });

        // 2️⃣ Create fresh membership
        const entity = await RoomUserEntity.create({
            room_id: roomId,
            user_name: this.entity.user_name
        });

        this.roomUser = new RoomUser(entity);
    }


    async leaveRoom(): Promise<void> {
        if (!this.roomUser) return;

        await RoomUserEntity.destroy({
            where: { user_name: this.entity.user_name }
        });

        this.roomUser = undefined;
    }

    // -------------------------
    // Domain logic
    // -------------------------
    isAdmin(): boolean {
        return this.entity.role === "admin";
    }

    async rename(name: string): Promise<void> {
        this.entity.display_name = name;
        await this.entity.save();
    }
}
