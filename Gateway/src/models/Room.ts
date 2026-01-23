import { RoomEntity, RoomState } from "./database";

export class Room {
  constructor(private readonly entity: RoomEntity) {}

  get id() {
    return this.entity.id;
  }

  get name() {
    return this.entity.name;
  }

  get state() {
    return this.entity.state;
  }

  get startTime() {
    return this.entity.start_time;
  }

  get endTime() {
    return this.entity.end_time;
  }

  get width() {
    return this.entity.width;
  }

  get height() {
    return this.entity.height;
  }

  get mapNumber() {
    return this.entity.map_number;
  }

  get maxPlayers() {
    return this.entity.max_players;
  }

  get playersCount() {
    return this.entity.players_count;
  }

  get speed() {
    return this.entity.speed;
  }

  get maxMins() {
    return this.entity.max_mins;
  }

  get armyGrowSpeed() {
    return this.entity.army_grow_speed;
  }

  get initialArmySize() {
    return this.entity.initial_army_size;
  }

  get defenseRate() {
    return this.entity.defense_rate;
  }

  get defenseBase() {
    return this.entity.defense_base;
  }

  get backgroundPlayer() {
    return this.entity.background_player;
  }

  async rename(name: string) {
    this.entity.name = name;
    await this.entity.save();
  }

  async updateState(state: RoomState) {
    this.entity.state = state;
    await this.entity.save();
  }

  async updateStartTime(startTime: Date | null) {
    this.entity.start_time = startTime;
    await this.entity.save();
  }

  async updateEndTime(endTime: Date | null) {
    this.entity.end_time = endTime;
    await this.entity.save();
  }

  async updatePlayersCount(playersCount: number) {
    this.entity.players_count = playersCount;
    await this.entity.save();
  }
}
