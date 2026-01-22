import type { GatewayRoom } from '../../types/api';

export type RoomFormState = {
  name: string;
  userNames: string;
  width: string;
  height: string;
  map_number: string;
  max_players: string;
  speed: string;
  max_mins: string;
  army_grow_speed: string;
  initial_army_size: string;
  defense_rate: string;
  defense_base: string;
  background_player: string;
};

export type RoomAddUsersFormState = {
  roomId: string;
  userNames: string;
};

export type RoomEnterFormState = {
  roomId: string;
  userName: string;
};

export type RoomLeaveFormState = {
  roomId: string;
};

export type RoomStartFormState = {
  roomId: string;
};

export type RoomsState = {
  rooms: GatewayRoom[];
};
