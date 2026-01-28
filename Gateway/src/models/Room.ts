import { RoomEntity, RoomState } from "./database";
import type WebSocket from "ws";
import { WorldBridge } from "../world/WorldBridge";
import { WorldState } from "../world/WorldState";
import {
    WsMessageTypes,
    type ClientMessage,
    type ClientActionMessage,
    type ClientInitPlayerMessage,
    type ServerMessage,
    type ServerTickMessage,
    type Player
} from "../ws/WsMessage";

export type CreateRoomParams = {
    name: string;
    width: number;
    height: number;

    map_number?: number;
    max_players?: number;
    speed?: number;
    max_mins?: number;
    army_grow_speed?: number;
    initial_army_size?: number;
    defense_rate?: number;
    defense_base?: number;
    background_player?: number;
};

export class Room {
    /* =====================
     * Runtime state
     * ===================== */
    private readonly players = new Set<string>();
    private readonly sockets = new Map<string, WebSocket>();    // <user_name, websocket>
    private readonly world: WorldBridge;

    /* =====================
     * Construction
     * ===================== */
    private constructor(private readonly entity: RoomEntity) {
        try {
            this.entity.state = RoomState.started;
            this.entity.start_time = new Date();
            this.world = new WorldBridge(entity.id);
        } catch {
            this.entity.state = RoomState.notStarted;
            this.entity.start_time = null;
            throw new Error("Failed to initialize world");
        }
        this.entity.save();
    }

    /* =====================
     * Database & entity
     * ===================== */
    static async load(roomId: number): Promise<Room | null> {
        const entity = await RoomEntity.findByPk(roomId);
        return entity ? new Room(entity) : null;
    }

    static async getAllRooms(): Promise<Room[]> {
        const entities = await RoomEntity.findAll();
        return entities.map(entity => new Room(entity));
    }


    static async create(params: CreateRoomParams): Promise<Room> {
        const [entity] = await RoomEntity.findOrCreate({
            where: { name: params.name },
            defaults: {
                name: params.name,
                width: params.width,
                height: params.height,
                state: RoomState.notStarted,
                players_count: 0,
                map_number: params.map_number ?? 1,
                max_players: params.max_players ?? 8,
                speed: params.speed ?? 1,
                max_mins: params.max_mins ?? 30,
                army_grow_speed: params.army_grow_speed ?? 1,
                initial_army_size: params.initial_army_size ?? 10,
                defense_rate: params.defense_rate ?? 1,
                defense_base: params.defense_base ?? 1,
                background_player: params.background_player ?? 0
            }
        });

        return new Room(entity);
    }

    id(): number {
        return this.entity.id;
    }

    /* =========================
     * Player & socket handling
     * ========================= */
    addPlayer(userId: string, ws: WebSocket): void {
        this.players.add(userId);
        this.sockets.set(userId, ws);

        ws.on("message", (raw) => {
            this.onClientMessage(userId, raw);
        });

        ws.on("close", () => {
            this.players.delete(userId);
            this.sockets.delete(userId);
            //   this.world.removePlayer(userId);
        });
    }

    removePlayer(user_name: string): void {
        this.players.delete(user_name);
        this.sockets.delete(user_name);
    }

    /* =====================
     * Manage World as a Administrator
     * ===================== */
    public async restartWorld(): Promise<WorldState> {
        return await this.world.getWorldState();
    }

    /* =====================
     * Message routing
     * ===================== */
    private onClientMessage(userId: string, raw: WebSocket.RawData): void {
        let msg: ClientMessage;

        try {
            msg = JSON.parse(raw.toString());
        } catch {
            return;
        }

        if (!this.players.has(userId)) return;

        switch (msg.type) {
            case WsMessageTypes.INIT_PLAYER: {
                const m = msg as ClientInitPlayerMessage;
                // this.world.initPlayers(userId, m.initX, m.initY);
                break;
            }

            case WsMessageTypes.ACTION: {
                const m = msg as ClientActionMessage;
                // this.world.handleAction(userId, {
                //     actionType: m.actionType,
                //     toPlayer: m.toPlayer,
                //     amount: m.amount
                // });
                break;
            }

            default:
                break;
        }
    }

    /* =====================
     * Broadcasting
     * ===================== */
    broadcast(payload: ServerMessage): void {
        const data = JSON.stringify(payload);
        for (const ws of this.sockets.values()) {
            ws.send(data);
        }
    }

    async getWorldState(): Promise<WorldState> {
        return await this.world.getWorldState();
    }

    /* =====================
     * Tick loop (called by scheduler / worker)
     * ===================== */
    async tick(): Promise<void> {
        // const snapshot = await this.world.tick();

        // const msg: ServerTickMessage = {
        //     type: WsMessageTypes.TICK,
        //     actions: snapshot.actions,
        //     Armies: snapshot.armies,
        //     Captions: snapshot.captions,
        //     defeated: snapshot.defeated
        // };

        // this.broadcast(msg);
    }

    /* =====================
     * Room info helpers
     * ===================== */
    getRoomPlayers(): Player[] {
        return Array.from(this.players).map((userId, i) => ({
            playerNo: i,
            displayName: userId
        }));
    }
}
