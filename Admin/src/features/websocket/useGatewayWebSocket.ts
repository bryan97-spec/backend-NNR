import { useEffect, useRef, useState } from 'react';
import type { WebSocketFormState, WebSocketStatus } from './websocket.types';

export type UseGatewayWebSocketOptions = {
  baseUrl: string;
  token: string;
};

export enum WsMessageTypes {
  /* ----------------------------
   * SERVER -> CLIENT (100–199)
   * ---------------------------- */
  ROOM_PLAYERS = 100,
  INIT_PLAYERS = 101,
  TICK = 102,

  /* ----------------------------
   * CLIENT -> SERVER (200–299)
   * ---------------------------- */
  ACTION = 200,
  INIT_PLAYER = 201,
  GET_READY = 202
}

type WsPayload = {
  type: WsMessageTypes;
  [key: string]: unknown;
};

export function useGatewayWebSocket({ baseUrl, token }: UseGatewayWebSocketOptions) {
  const [status, setStatus] = useState<WebSocketStatus>('disconnected');
  const [messages, setMessages] = useState<string[]>([]);
  const [form, setForm] = useState<WebSocketFormState>({
    urlOverride: '',
    roomId: '',
    roomIds: ''
  });
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    return () => {
      wsRef.current?.close(1000, 'Component unmounted');
    };
  }, []);

  useEffect(() => {
    setForm((prev) => ({ ...prev, urlOverride: buildWsUrl() }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, baseUrl]);

  const appendMessage = (label: string, payload: unknown) => {
    const timestamp = new Date().toLocaleTimeString();
    const message = typeof payload === 'string' ? payload : JSON.stringify(payload, null, 2);
    setMessages((prev) => [`[${timestamp}] ${label}: ${message}`, ...prev]);
  };

  const buildWsUrl = (override?: string) => {
    const trimmedOverride = override?.trim() ?? '';
    if (trimmedOverride) {
      return trimmedOverride;
    }
    const encodedToken = encodeURIComponent(token);
    try {
      const url = new URL(baseUrl);
      url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
      url.pathname = `${url.pathname.replace(/\/$/, '')}/ws`;
      url.search = `?token=${encodedToken}`;
      return url.toString();
    } catch {
      const normalizedBaseUrl = baseUrl.replace(/\/$/, '');
      const wsBaseUrl = normalizedBaseUrl.replace(/^http/, 'ws');
      return `${wsBaseUrl}/ws?token=${encodedToken}`;
    }
  };

  const connect = () => {
    if (wsRef.current) {
      wsRef.current.close();
    }
    const wsUrl = buildWsUrl(form.urlOverride);
    const socket = new WebSocket(wsUrl);
    wsRef.current = socket;
    setStatus('connecting');
    appendMessage('connect', `Connecting to ${wsUrl}`);

    socket.addEventListener('open', () => {
      setStatus('connected');
      appendMessage('open', 'WebSocket connected');
    });

    socket.addEventListener('message', (event) => {
      appendMessage('message', event.data);
    });

    socket.addEventListener('close', (event) => {
      setStatus('disconnected');
      appendMessage('close', `Connection closed (${event.code}: ${event.reason})`);
    });

    socket.addEventListener('error', () => {
      setStatus('error');
      appendMessage('error', 'WebSocket error');
    });
  };

  const disconnect = () => {
    if (wsRef.current) {
      wsRef.current.close(1000, 'Disconnected by client');
      wsRef.current = null;
      setStatus('disconnected');
    }
  };

  const send = (payload: WsPayload) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      appendMessage('send', 'WebSocket is not connected');
      return;
    }
    wsRef.current.send(JSON.stringify(payload));
    appendMessage('send', payload);
  };

  // const joinRoom = () => {
  //   const roomId = Number(form.roomId);
  //   if (!roomId) {
  //     appendMessage('send', 'Provide a valid room ID');
  //     return;
  //   }
  //   send({ type: 'join_room', roomId });
  // };

  // const joinRooms = () => {
  //   const roomIds = form.roomIds
  //     .split(',')
  //     .map((id) => Number(id.trim()))
  //     .filter((id) => !Number.isNaN(id));
  //   if (roomIds.length === 0) {
  //     appendMessage('send', 'Provide at least one room ID');
  //     return;
  //   }
  //   send({ type: 'join_rooms', roomIds });
  // };

  // const leaveRoom = () => {
  //   const roomId = Number(form.roomId);
  //   if (!roomId) {
  //     appendMessage('send', 'Provide a valid room ID');
  //     return;
  //   }
  //   send({ type: 'leave_room', roomId });
  // };

  const getReady = () => {
    send({ type: WsMessageTypes.GET_READY });
  };

  const clearMessages = () => setMessages([]);

  return {
    status,
    messages,
    form,
    setForm,
    connect,
    disconnect,
    // joinRoom,
    // joinRooms,
    // leaveRoom,
    getReady: getReady,
    clearMessages
  };
}
