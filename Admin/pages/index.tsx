import { useEffect, useMemo, useRef, useState } from 'react';
import type { GatewayRoom } from '../lib/gatewayClient';
import { getGateway, postGateway, putGateway, requestGateway } from '../lib/gatewayClient';

const DEFAULT_BASE_URL = 'http://localhost:3000';

type ResponseState = {
  title: string;
  payload: unknown;
  status?: number;
  ok?: boolean;
  error?: string;
};

export default function Home() {
  const [baseUrl, setBaseUrl] = useState<string>(
    process.env.NEXT_PUBLIC_GATEWAY_URL || DEFAULT_BASE_URL
  );
  const [token, setToken] = useState<string>('');
  const [response, setResponse] = useState<ResponseState | null>(null);
  const [rooms, setRooms] = useState<GatewayRoom[]>([]);

  const [registerUserId, setRegisterUserId] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [registerDisplayName, setRegisterDisplayName] = useState('');

  const [loginUserId, setLoginUserId] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [displayNameUserId, setDisplayNameUserId] = useState('');
  const [displayNameValue, setDisplayNameValue] = useState('');

  const [roomName, setRoomName] = useState('');
  const [roomUserIds, setRoomUserIds] = useState('');

  const [roomIdToAdd, setRoomIdToAdd] = useState('');
  const [roomAddUserIds, setRoomAddUserIds] = useState('');
  const [wsUrlOverride, setWsUrlOverride] = useState('');
  const [wsRoomId, setWsRoomId] = useState('');
  const [wsRoomIds, setWsRoomIds] = useState('');
  const [wsStatus, setWsStatus] = useState<'disconnected' | 'connecting' | 'connected' | 'error'>(
    'disconnected'
  );
  const [wsMessages, setWsMessages] = useState<string[]>([]);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    return () => {
      wsRef.current?.close(1000, 'Component unmounted');
    };
  }, []);

  useEffect(() => {
    setWsUrlOverride(buildWsUrl());
  }, [token]);

  const formattedResponse = useMemo(() => {
    if (!response) return '';
    return JSON.stringify(
      {
        status: response.status,
        ok: response.ok,
        error: response.error,
        payload: response.payload
      },
      null,
      2
    );
  }, [response]);

  const updateResponse = (title: string, result: { status: number; ok: boolean; error?: string; data: unknown }) => {
    setResponse({
      title,
      status: result.status,
      ok: result.ok,
      error: result.error,
      payload: result.data
    });
  };

  const appendWsMessage = (label: string, payload: unknown) => {
    const timestamp = new Date().toLocaleTimeString();
    const message =
      typeof payload === 'string' ? payload : JSON.stringify(payload, null, 2);
    setWsMessages((prev) => [`[${timestamp}] ${label}: ${message}`, ...prev]);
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

  const handleWsConnect = () => {
    if (wsRef.current) {
      wsRef.current.close();
    }
    const wsUrl = buildWsUrl(wsUrlOverride);
    const socket = new WebSocket(wsUrl);
    wsRef.current = socket;
    setWsStatus('connecting');
    appendWsMessage('connect', `Connecting to ${wsUrl}`);

    socket.addEventListener('open', () => {
      setWsStatus('connected');
      appendWsMessage('open', 'WebSocket connected');
    });

    socket.addEventListener('message', (event) => {
      appendWsMessage('message', event.data);
    });

    socket.addEventListener('close', (event) => {
      setWsStatus('disconnected');
      appendWsMessage('close', `Connection closed (${event.code}: ${event.reason})`);
    });

    socket.addEventListener('error', () => {
      setWsStatus('error');
      appendWsMessage('error', 'WebSocket error');
    });
  };

  const handleWsDisconnect = () => {
    if (wsRef.current) {
      wsRef.current.close(1000, 'Disconnected by client');
      wsRef.current = null;
      setWsStatus('disconnected');
    }
  };

  const handleWsSend = (payload: Record<string, unknown>) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      appendWsMessage('send', 'WebSocket is not connected');
      return;
    }
    wsRef.current.send(JSON.stringify(payload));
    appendWsMessage('send', payload);
  };

  const handleWsJoinRoom = () => {
    const roomId = Number(wsRoomId);
    if (!roomId) {
      appendWsMessage('send', 'Provide a valid room ID');
      return;
    }
    handleWsSend({ type: 'join_room', roomId });
  };

  const handleWsJoinRooms = () => {
    const roomIds = wsRoomIds
      .split(',')
      .map((id) => Number(id.trim()))
      .filter((id) => !Number.isNaN(id));
    if (roomIds.length === 0) {
      appendWsMessage('send', 'Provide at least one room ID');
      return;
    }
    handleWsSend({ type: 'join_rooms', roomIds });
  };

  const handleWsLeaveRoom = () => {
    const roomId = Number(wsRoomId);
    if (!roomId) {
      appendWsMessage('send', 'Provide a valid room ID');
      return;
    }
    handleWsSend({ type: 'leave_room', roomId });
  };

  const handleRegister = async () => {
    const result = await postGateway<{ message: string; userId: number }>(baseUrl, '/auth/register', {
      user_id: registerUserId,
      password: registerPassword,
      display_name: registerDisplayName || undefined
    });
    console.log(baseUrl)
    updateResponse('Register user', result);
  };

  const handleLogin = async () => {
    const result = await postGateway<{ token: string }>(baseUrl, '/auth/login', {
      user_id: loginUserId,
      password: loginPassword
    });
    updateResponse('Login', result);
    if (result.ok && result.data?.token) {
      setToken(result.data.token);
      
    }
  };

  const handleLogout = async () => {
    const result = await postGateway<{ message: string }>(baseUrl, '/auth/logout', {}, token);
    updateResponse('Logout', result);
  };

  const handleDisplayNameUpdate = async () => {
    const result = await putGateway<{ message: string }>(baseUrl, '/auth/display-name', {
      user_id: displayNameUserId,
      display_name: displayNameValue
    });
    updateResponse('Update display name', result);
  };

  const handleRoomCreate = async () => {
    const userIds = roomUserIds
      .split(',')
      .map((id) => Number(id.trim()))
      .filter((id) => !Number.isNaN(id));
    const result = await postGateway<{ message: string; roomId: number }>(baseUrl, '/rooms', {
      name: roomName,
      userIds: userIds.length > 0 ? userIds : undefined
    }, token);
    updateResponse('Create room', result);
  };

  const handleRoomList = async () => {
    const result = await getGateway<GatewayRoom[]>(baseUrl, '/rooms');
    updateResponse('List rooms', result);
    if (result.ok && result.data) {
      setRooms(result.data);
    }
  };

  const handleRoomAddUsers = async () => {
    const userIds = roomAddUserIds
      .split(',')
      .map((id) => Number(id.trim()))
      .filter((id) => !Number.isNaN(id));
    const result = await postGateway<{ message: string }>(baseUrl, `/rooms/${roomIdToAdd}/users`, {
      userIds
    }, token);
    updateResponse('Add users to room', result);
  };

  const handleHealthCheck = async () => {
    const result = await requestGateway<Record<string, unknown>>(baseUrl, '/', {
      method: 'GET'
    });
    updateResponse('Gateway root check', result);
  };

  return (
    <main className="page">
      <header className="hero">
        <div>
          <p className="eyebrow">Gateway Admin</p>
          <h1>Gateway management &amp; smoke tests</h1>
          <p className="subtitle">
            Use these tools to validate the Gateway API, create users, manage rooms,
            and run quick smoke tests for the backend.
          </p>
          <div className="actions">
            <button type="button" className="primary" onClick={handleHealthCheck}>
              Run root check
            </button>
            <button type="button" className="ghost" onClick={handleRoomList}>
              Refresh rooms
            </button>
          </div>
        </div>
        <div className="card">
          <h2>Gateway connection</h2>
          <label className="field">
            <span>Base URL</span>
            <input
              type="text"
              value={baseUrl}
              onChange={(event) => setBaseUrl(event.target.value)}
              placeholder="http://localhost:3000"
            />
          </label>
          <label className="field">
            <span>JWT token</span>
            <input
              type="text"
              value={token}
              onChange={(event) => setToken(event.target.value)}
              placeholder="Paste token from login"
            />
          </label>
          <p className="hint">Set NEXT_PUBLIC_GATEWAY_URL to prefill the base URL.</p>
        </div>
      </header>

      <section className="grid">
        <article>
          <h3>Register user</h3>
          <label className="field">
            <span>User ID</span>
            <input
              type="text"
              value={registerUserId}
              onChange={(event) => setRegisterUserId(event.target.value)}
            />
          </label>
          <label className="field">
            <span>Password</span>
            <input
              type="password"
              value={registerPassword}
              onChange={(event) => setRegisterPassword(event.target.value)}
            />
          </label>
          <label className="field">
            <span>Display name</span>
            <input
              type="text"
              value={registerDisplayName}
              onChange={(event) => setRegisterDisplayName(event.target.value)}
            />
          </label>
          <button type="button" className="primary" onClick={handleRegister}>
            Create user
          </button>
        </article>

        <article>
          <h3>Login / Logout</h3>
          <label className="field">
            <span>User ID</span>
            <input
              type="text"
              value={loginUserId}
              onChange={(event) => setLoginUserId(event.target.value)}
            />
          </label>
          <label className="field">
            <span>Password</span>
            <input
              type="password"
              value={loginPassword}
              onChange={(event) => setLoginPassword(event.target.value)}
            />
          </label>
          <div className="stack">
            <button type="button" className="primary" onClick={handleLogin}>
              Login
            </button>
            <button type="button" className="ghost" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </article>

        <article>
          <h3>Update display name</h3>
          <label className="field">
            <span>User ID</span>
            <input
              type="text"
              value={displayNameUserId}
              onChange={(event) => setDisplayNameUserId(event.target.value)}
            />
          </label>
          <label className="field">
            <span>New display name</span>
            <input
              type="text"
              value={displayNameValue}
              onChange={(event) => setDisplayNameValue(event.target.value)}
            />
          </label>
          <button type="button" className="primary" onClick={handleDisplayNameUpdate}>
            Update name
          </button>
        </article>

        <article>
          <h3>Create room</h3>
          <label className="field">
            <span>Room name</span>
            <input
              type="text"
              value={roomName}
              onChange={(event) => setRoomName(event.target.value)}
            />
          </label>
          <label className="field">
            <span>User IDs (comma separated)</span>
            <input
              type="text"
              value={roomUserIds}
              onChange={(event) => setRoomUserIds(event.target.value)}
              placeholder="1, 2, 3"
            />
          </label>
          <button type="button" className="primary" onClick={handleRoomCreate}>
            Create room
          </button>
        </article>

        <article>
          <h3>Add users to room</h3>
          <label className="field">
            <span>Room ID</span>
            <input
              type="number"
              value={roomIdToAdd}
              onChange={(event) => setRoomIdToAdd(event.target.value)}
            />
          </label>
          <label className="field">
            <span>User IDs (comma separated)</span>
            <input
              type="text"
              value={roomAddUserIds}
              onChange={(event) => setRoomAddUserIds(event.target.value)}
              placeholder="1, 2, 3"
            />
          </label>
          <button type="button" className="primary" onClick={handleRoomAddUsers}>
            Add users
          </button>
        </article>
      </section>
      <section className="grid">
        <article>
          <h3>WebSocket tester</h3>
          <label className="field">
            <span>WebSocket URL (optional override)</span>
            <input
              type="text"
              value={wsUrlOverride}
              onChange={(event) => setWsUrlOverride(event.target.value)}
              placeholder="ws://localhost:3001/ws?token=..."
            />
          </label>
          <div className="actions">
            <button type="button" className="primary" onClick={handleWsConnect}>
              Connect
            </button>
            <button type="button" className="ghost" onClick={handleWsDisconnect}>
              Disconnect
            </button>
          </div>
          <p className="hint">Status: {wsStatus}</p>
          <label className="field">
            <span>Room ID</span>
            <input
              type="text"
              value={wsRoomId}
              onChange={(event) => setWsRoomId(event.target.value)}
              placeholder="Room id for join/leave"
            />
          </label>
          <label className="field">
            <span>Room IDs (comma separated)</span>
            <input
              type="text"
              value={wsRoomIds}
              onChange={(event) => setWsRoomIds(event.target.value)}
              placeholder="1, 2, 3"
            />
          </label>
          <div className="actions">
            <button type="button" className="primary" onClick={handleWsJoinRoom}>
              Join room
            </button>
            <button type="button" className="ghost" onClick={handleWsLeaveRoom}>
              Leave room
            </button>
            <button type="button" className="ghost" onClick={handleWsJoinRooms}>
              Join rooms
            </button>
          </div>
          <div className="card">
            <h4>WebSocket log</h4>
            <div className="code-block">
              <pre>{wsMessages.length ? wsMessages.join('\n\n') : 'No messages yet.'}</pre>
            </div>
            <button type="button" className="ghost" onClick={() => setWsMessages([])}>
              Clear log
            </button>
          </div>
        </article>

      </section>


      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>Rooms</h2>
            <p className="muted">Loaded rooms from Gateway /rooms endpoint.</p>
          </div>
          <button type="button" className="ghost" onClick={handleRoomList}>
            Reload
          </button>
        </div>
        <div className="panel-body">
          {rooms.length === 0 ? (
            <p className="muted">No rooms loaded yet. Click “Reload” to fetch rooms.</p>
          ) : (
            <ul className="rooms">
              {rooms.map((room) => (
                <li key={room.id}>
                  <h4>{room.name}</h4>
                  <p className="muted">
                    Room ID: {room.id} · Users:{' '}
                    {room.users?.map((user) => user.user_id).join(', ') || 'None'}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>Latest response</h2>
            <p className="muted">Inspect the most recent Gateway API response.</p>
          </div>
          {response?.title && <span className="badge">{response.title}</span>}
        </div>
        <pre className="response">{formattedResponse || 'No response yet.'}</pre>
      </section>
    </main>
  );
}
