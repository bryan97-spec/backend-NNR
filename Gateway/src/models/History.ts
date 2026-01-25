import { HistoryEntity } from "./database";

export class History {
  constructor(private readonly entity: HistoryEntity) {}

  get roomId() {
    return this.entity.room_id;
  }

  get startTime() {
    return this.entity.start_time;
  }

  get endTime() {
    return this.entity.end_time;
  }

  get winner1() {
    return this.entity.winner1;
  }

  get winner2() {
    return this.entity.winner2;
  }

  get winner3() {
    return this.entity.winner3;
  }

  async updateEndTime(endTime: Date | null) {
    this.entity.end_time = endTime;
    await this.entity.save();
  }

  async updateWinners(winner1: string | null, winner2: string | null, winner3: string | null) {
    this.entity.winner1 = winner1;
    this.entity.winner2 = winner2;
    this.entity.winner3 = winner3;
    await this.entity.save();
  }
}
