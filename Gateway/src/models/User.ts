import { UserEntity } from "./database";


export class User {
  constructor(private readonly entity: UserEntity) {}

  get id() {
    return this.entity.id;
  }

  isAdmin(): boolean {
    return this.entity.role === 'admin';
  }

  async rename(name: string) {
    this.entity.display_name = name;
    await this.entity.save();
  }
}