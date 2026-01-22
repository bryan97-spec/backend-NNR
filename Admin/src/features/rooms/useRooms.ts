import { useState } from 'react';
import { getGateway, postGateway } from '../../lib/gatewayClient';
import type { RequestResult } from '../../lib/gatewayClient';
import type { GatewayRoom } from '../../types/api';
import type { RoomAddUsersFormState, RoomEnterFormState, RoomFormState } from './rooms.types';

export type UseRoomsOptions = {
  baseUrl: string;
  token: string;
  onResponse: (title: string, result: RequestResult<unknown>) => void;
};

export function useRooms({ baseUrl, token, onResponse }: UseRoomsOptions) {
  const [rooms, setRooms] = useState<GatewayRoom[]>([]);
  const [roomForm, setRoomForm] = useState<RoomFormState>({
    name: '',
    userIds: ''
  });
  const [addUsersForm, setAddUsersForm] = useState<RoomAddUsersFormState>({
    roomId: '',
    userIds: ''
  });
  const [enterRoomForm, setEnterRoomForm] = useState<RoomEnterFormState>({
    roomId: '',
    userId: ''
  });

  const handleRoomCreate = async () => {
    const userIds = roomForm.userIds
      .split(',')
      .map((id) => Number(id.trim()))
      .filter((id) => !Number.isNaN(id));
    const result = await postGateway<{ message: string; roomId: number }>(
      baseUrl,
      '/rooms',
      {
        name: roomForm.name,
        userIds: userIds.length > 0 ? userIds : undefined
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
    const userIds = addUsersForm.userIds
      .split(',')
      .map((id) => Number(id.trim()))
      .filter((id) => !Number.isNaN(id));
    const result = await postGateway<{ message: string }>(
      baseUrl,
      `/rooms/${addUsersForm.roomId}/users`,
      {
        userIds
      },
      token
    );
    onResponse('Add users to room', result);
  };

  const handleEnterRoom = async () => {
    const userId = Number(enterRoomForm.userId);
    const result = await postGateway<{ message: string }>(
      baseUrl,
      `/rooms/${enterRoomForm.roomId}/enter`,
      {
        userId: Number.isNaN(userId) ? undefined : userId
      },
      token
    );
    onResponse('Enter room', result);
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
    handleRoomCreate,
    handleRoomList,
    handleRoomAddUsers,
    handleEnterRoom
  };
}
