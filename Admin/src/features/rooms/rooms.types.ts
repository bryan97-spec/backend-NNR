import type { GatewayRoom } from '../../types/api';

export type RoomFormState = {
  name: string;
  userNames: string;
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

export type RoomsState = {
  rooms: GatewayRoom[];
};
