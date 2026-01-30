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
import { TickRingBuffer } from "./TickRingBuffer";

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
    private readonly players = new Map<string, Boolean>();      // <user_name, ready>
    private readonly sockets = new Map<string, WebSocket>();    // <user_name, websocket>
    private readonly world: WorldBridge;

    private clientTickTimer: NodeJS.Timeout | null = null;
    private readonly CLIENT_TICK_INTERVAL_MS = 200;

    private tickBuffer: TickRingBuffer;
    private tick_id: number = 0;
    private lobby_tick_id: number = 0;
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
        this.tickBuffer = new TickRingBuffer(this.entity.bufferred_ticks);
        this.startClientTickLoop();
        this.entity.save();
    }

    private startClientTickLoop(): void {
        if (this.clientTickTimer) return; // prevent double start

        this.clientTickTimer = setInterval(async () => {
            try {
                const readyPlayers = Array
                    .from(this.players.values())
                    .filter(v => v === true)
                    .length;

                // No players → nothing to do
                if (readyPlayers === 0) {
                    return;
                }

                // Lobby phase
                if (this.world.world_state < WorldState.Running) {
                    this.lobby_tick_id++;

                    const lobbyLimit = this.entity.lobby_secs * 5;
                    const shouldStartWorld =
                        this.lobby_tick_id >= lobbyLimit;

                    if (shouldStartWorld) {
                        this.world.startWorld();
                        return; // world just started, skip this tick
                    }
                }

                // Normal tick execution
                this.tick_id++;
                await this.clientTick();

            } catch (err) {
                console.error("Room tick failed:", err);
            }
        }, this.CLIENT_TICK_INTERVAL_MS);
    }


    private stopClientTickLoop(): void {
        if (!this.clientTickTimer) return;

        clearInterval(this.clientTickTimer);
        this.clientTickTimer = null;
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

        // start world automatically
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
    addPlayer(user_name: string, ws: WebSocket): void {
        this.players.set(user_name, false);
        this.sockets.set(user_name, ws);

        ws.on("message", (raw) => {
            this.onClientMessage(user_name, raw);
        });

        ws.on("close", () => {
            this.players.delete(user_name);
            this.sockets.delete(user_name);
            //   this.world.removePlayer(userId);
        });
    }

    readyPlayer(user_name: string): boolean {
        // 1. Check if player already exists
        if (this.players.has(user_name)) {
            return false; // already ready / already in room
        }

        // 2. Check if websocket already exists for this user
        const socket = this.sockets.get(user_name);
        if (!socket) {
            return false; // no websocket → invalid state
        }

        // Optional: check socket state
        if (socket.readyState !== socket.OPEN) {
            return false; // socket exists but is not usable
        }

        // 3. Mark player as ready
        this.players.set(user_name, true);
        return true;
    }


    removePlayer(user_name: string): void {
        this.players.delete(user_name);
        this.sockets.delete(user_name);
    }

    /* =====================
     * Manage World as a Administrator
     * ===================== */
    public restartWorld(): WorldState {

        return this.world.getWorldState();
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

    getWorldState(): WorldState {
        return this.world.getWorldState();
    }

    /* =====================
     * Tick loop (called by scheduler / worker)
     * ===================== */
    async clientTick(): Promise<void> {

        var tickMessage;

        switch (this.world.world_state) {
            case WorldState.InitPlayers:
                tickMessage = {
                    type: WsMessageTypes.TICK,
                    tick_id: this.tick_id,
                    // action_vectors: ServerActionVector[];
                    action_vectors: [],
                    armies: [],
                    // armies: number[];
                    // captions: PlayerCaption[]
                    captions: [],
                    // defeated?: number[];
                    defeated: []
                }
                break;

            case WorldState.Running: {
                tickMessage = {
                    type: WsMessageTypes.TICK,
                    tick_id: this.tick_id,
                    // action_vectors: ServerActionVector[];
                    action_vectors: [],
                    armies: [],
                    // armies: number[];
                    // captions: PlayerCaption[]
                    captions: [],
                    // defeated?: number[];
                    defeated: []
                }

                this.tickBuffer.push(tickMessage);

                break;
            }
            default:
                break;
        }

        this.broadcast(tickMessage);

    }

    /* =====================
     * Room info helpers
     * ===================== */
    getRoomPlayers(): Player[] {
        return Array.from(this.players.entries()).map(
            ([userName, ready], i) => ({
                playerNo: i,
                displayName: userName,
                ready
            })
        );
    }
}
