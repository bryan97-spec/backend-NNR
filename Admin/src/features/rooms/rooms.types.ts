import type { GatewayRoom } from '../../types/api';

export type RoomFormState = {
  name: string;
  userIds: string;
};

export type RoomAddUsersFormState = {
  roomId: string;
  userIds: string;
};

export type RoomEnterFormState = {
  roomId: string;
  userId: string;
};

export type RoomsState = {
  rooms: GatewayRoom[];
};
