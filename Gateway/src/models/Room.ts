import { RoomEntity, RoomState } from "./database";
import type WebSocket from 'ws';
import { WorldBridge } from '../world/WorldBridge';
import { WorldState } from '../world/WorldState';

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
    // =====================
    // Runtime state
    // =====================
    private readonly players = new Set<string>();
    private readonly sockets = new Map<string, WebSocket>();
    private readonly world: WorldBridge;

    // =====================
    // Construction
    // =====================
    private constructor(private readonly entity: RoomEntity) {
        try {
            this.entity.state = RoomState.started;
            this.entity.start_time = new Date();
            this.world = new WorldBridge(entity.id);
        } catch (error) {
            this.entity.state = RoomState.notStarted;
            this.entity.start_time = null;
        }
        this.entity.save();
    }

    // =====================
    // Database
    // =====================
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

    static async load(roomId: number): Promise<Room | null> {
        const entity = await RoomEntity.findByPk(roomId);
        if (!entity) {
            return null;
        }
        return new Room(entity);
    }

    // =====================
    // Read-only DB access
    // =====================
    get id(): number {
        return this.entity.id;
    }

    get name(): string {
        return this.entity.name;
    }

    // =========================
    // Runtime Player management
    // =========================
    addPlayer(userId: string): void {
        this.players.add(userId);
    }

    removePlayer(userId: string): void {
        this.players.delete(userId);
        this.sockets.delete(userId);
    }

    // ==============================
    // WebSocket handling with client
    // ==============================
    attachSocket(userId: string, ws: WebSocket): void {
        this.sockets.set(userId, ws);

        ws.on('message', (raw) => {
            this.onClientMessage(userId, raw);
        });

        ws.on('close', () => {
            this.sockets.delete(userId);
        });
    }

    broadcast(payload: Record<string, unknown>): void {
        const data = JSON.stringify(payload);
        for (const ws of this.sockets.values()) {
            ws.send(data);
        }
    }

    private sendToUser(userId: string, payload: Record<string, unknown>): void {
        const ws = this.sockets.get(userId);
        if (!ws) {
            return;
        }
        ws.send(JSON.stringify(payload));
    }

    // =====================
    // World interaction
    // =====================
    async restartWorld(): Promise<void> {
        await this.world.restart();
    }

    getWorldState(): WorldState {
        return this.world.getWorldState();
    }

    private onClientMessage(userId: string, raw: WebSocket.RawData): void {
        try {
            const message = JSON.parse(raw.toString());
            if (typeof message !== 'object' || message === null) {
                return;
            }

            const type = 'type' in message ? (message as { type?: unknown }).type : undefined;
            if (type === 'enter_world') {
                this.handleEnterWorld(userId);
                return;
            }

            if (!this.players.has(userId)) {
                return;
            }

            this.world.handlePlayerInput(userId, message);
        } catch {
            // ignore invalid payloads
        }
    }

    private handleEnterWorld(userId: string): void {
        const worldState = this.getWorldState();

        if (!this.players.has(userId)) {
            if (worldState !== WorldState.Lobby) {
                this.sendToUser(userId, {
                    type: 'enter_world_ok',
                    roomId: this.id,
                    roomState: this.mapWorldState(worldState)
                });
                return;
            }

            this.addPlayer(userId);
            this.world.enterWorld(userId);
        }

        this.sendToUser(userId, {
            type: 'enter_world_ok',
            roomId: this.id,
            roomState: this.mapWorldState(worldState)
        });
    }

    private mapWorldState(state: WorldState): number {
        switch (state) {
            case WorldState.Lobby:
                return 1;
            case WorldState.Running:
                return 2;
            default:
                return 1;
        }
    }
}





// export class Room {
//   private constructor(private readonly entity: RoomEntity) {}

//   static async getOrCreate(params: CreateRoomParams): Promise<Room> {
//     const [entity] = await RoomEntity.findOrCreate({
//       where: { name: params.name },
//       defaults: {
//         name: params.name,
//         width: params.width,
//         height: params.height,

//         state: RoomState.notStarted,
//         players_count: 0,

//         map_number: params.map_number ?? 1,
//         max_players: params.max_players ?? 8,
//         speed: params.speed ?? 1,
//         max_mins: params.max_mins ?? 30,
//         army_grow_speed: params.army_grow_speed ?? 1,
//         initial_army_size: params.initial_army_size ?? 10,
//         defense_rate: params.defense_rate ?? 1,
//         defense_base: params.defense_base ?? 1,
//         background_player: params.background_player ?? 0
//       }
//     });

//     return new Room(entity);
//   }

//   static createRoom() {
//     console.log('Hello from Room');
//   }

//   get id() {
//     return this.entity.id;
//   }

//   get name() {
//     return this.entity.name;
//   }

//   get state() {
//     return this.entity.state;
//   }

//   get startTime() {
//     return this.entity.start_time;
//   }

//   get endTime() {
//     return this.entity.end_time;
//   }

//   get width() {
//     return this.entity.width;
//   }

//   get height() {
//     return this.entity.height;
//   }

//   get mapNumber() {
//     return this.entity.map_number;
//   }

//   get maxPlayers() {
//     return this.entity.max_players;
//   }

//   get playersCount() {
//     return this.entity.players_count;
//   }

//   get speed() {
//     return this.entity.speed;
//   }

//   get maxMins() {
//     return this.entity.max_mins;
//   }

//   get armyGrowSpeed() {
//     return this.entity.army_grow_speed;
//   }

//   get initialArmySize() {
//     return this.entity.initial_army_size;
//   }

//   get defenseRate() {
//     return this.entity.defense_rate;
//   }

//   get defenseBase() {
//     return this.entity.defense_base;
//   }

//   get backgroundPlayer() {
//     return this.entity.background_player;
//   }

//   async rename(name: string) {
//     this.entity.name = name;
//     await this.entity.save();
//   }

//   async updateState(state: RoomState) {
//     this.entity.state = state;
//     await this.entity.save();
//   }

//   async updateStartTime(startTime: Date | null) {
//     this.entity.start_time = startTime;
//     await this.entity.save();
//   }

//   async updateEndTime(endTime: Date | null) {
//     this.entity.end_time = endTime;
//     await this.entity.save();
//   }

//   async updatePlayersCount(playersCount: number) {
//     this.entity.players_count = playersCount;
//     await this.entity.save();
//   }
// }
