import { useState } from 'react';
import { getGateway, postGateway } from '../../lib/gatewayClient';
import type { RequestResult } from '../../lib/gatewayClient';
import type { GatewayRoom } from '../../types/api';
import type {
  RoomAddUsersFormState,
  RoomEnterFormState,
  RoomFormState,
  RoomLeaveFormState,
  RoomStartFormState
} from './rooms.types';

export type UseRoomsOptions = {
  baseUrl: string;
  token: string;
  onResponse: (title: string, result: RequestResult<unknown>) => void;
};

export function useRooms({ baseUrl, token, onResponse }: UseRoomsOptions) {
  const parseOptionalNumber = (value: string) => {
    if (!value.trim()) {
      return undefined;
    }
    const parsed = Number(value);
    return Number.isNaN(parsed) ? undefined : parsed;
  };
  const [rooms, setRooms] = useState<GatewayRoom[]>([]);
  const [roomForm, setRoomForm] = useState<RoomFormState>({
    name: '',
    userNames: '',
    width: '',
    height: '',
    map_number: '',
    max_players: '',
    speed: '',
    max_mins: '',
    army_grow_speed: '',
    initial_army_size: '',
    defense_rate: '',
    defense_base: '',
    background_player: ''
  });
  const [addUsersForm, setAddUsersForm] = useState<RoomAddUsersFormState>({
    roomId: '',
    userNames: ''
  });
  const [enterRoomForm, setEnterRoomForm] = useState<RoomEnterFormState>({
    roomId: '',
    userName: ''
  });
  const [leaveRoomForm, setLeaveRoomForm] = useState<RoomLeaveFormState>({
    roomId: ''
  });
  const [startRoomForm, setStartRoomForm] = useState<RoomStartFormState>({
    roomId: ''
  });

  const handleRoomCreate = async () => {
    const userNames = roomForm.userNames
      .split(',')
      .map((userName) => userName.trim())
      .filter((userName) => userName.length > 0);
    const result = await postGateway<{ message: string; roomId: number }>(
      baseUrl,
      '/rooms',
      {
        name: roomForm.name,
        userNames: userNames.length > 0 ? userNames : undefined,
        width: parseOptionalNumber(roomForm.width),
        height: parseOptionalNumber(roomForm.height),
        map_number: parseOptionalNumber(roomForm.map_number),
        max_players: parseOptionalNumber(roomForm.max_players),
        speed: parseOptionalNumber(roomForm.speed),
        max_mins: parseOptionalNumber(roomForm.max_mins),
        army_grow_speed: parseOptionalNumber(roomForm.army_grow_speed),
        initial_army_size: parseOptionalNumber(roomForm.initial_army_size),
        defense_rate: parseOptionalNumber(roomForm.defense_rate),
        defense_base: parseOptionalNumber(roomForm.defense_base),
        background_player: parseOptionalNumber(roomForm.background_player)
      },
      token
    );
    onResponse('Create room', result);
  };

  const handleRoomList = async () => {
    const result = await getGateway<GatewayRoom[]>(baseUrl, '/rooms');
    onResponse('List rooms', result);
    if (result.ok && result.data) {
      setRooms(result.data);
    }
  };

  const handleRoomAddUsers = async () => {
    const userNames = addUsersForm.userNames
      .split(',')
      .map((userName) => userName.trim())
      .filter((userName) => userName.length > 0);
    const result = await postGateway<{ message: string }>(
      baseUrl,
      `/rooms/${addUsersForm.roomId}/users`,
      {
        userNames
      },
      token
    );
    onResponse('Add users to room', result);
  };

  const handleEnterRoom = async () => {
    const result = await postGateway<{ message: string }>(
      baseUrl,
      `/rooms/${enterRoomForm.roomId}/enter`,
      {
        user_name: enterRoomForm.userName || undefined
      },
      token
    );
    onResponse('Enter room', result);
  };

  const handleLeaveRoom = async () => {
    const result = await postGateway<{ message: string }>(
      baseUrl,
      `/rooms/${leaveRoomForm.roomId}/leave`,
      {},
      token
    );
    onResponse('Leave room', result);
  };

  const handleStartRoom = async () => {
    const result = await postGateway<{ message: string }>(
      baseUrl,
      `/rooms/${startRoomForm.roomId}/start`,
      {},
      token
    );
    onResponse('Start room', result);
  };

  return {
    rooms,
    setRooms,
    roomForm,
    setRoomForm,
    addUsersForm,
    setAddUsersForm,
    enterRoomForm,
    setEnterRoomForm,
    leaveRoomForm,
    setLeaveRoomForm,
    startRoomForm,
    setStartRoomForm,
    handleRoomCreate,
    handleRoomList,
    handleRoomAddUsers,
    handleEnterRoom,
    handleLeaveRoom,
    handleStartRoom
  };
}
