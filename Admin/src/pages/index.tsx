import { useMemo, useState } from 'react';
import { Button } from '../components/common/Button';
import { Field } from '../components/common/Field';
import { Header } from '../components/layout/Header';
import { Page } from '../components/layout/Page';
import { Panel } from '../components/layout/Panel';
import { AuthPanel } from '../features/auth/AuthPanel';
import { useAuth } from '../features/auth/useAuth';
import { RoomsPanel } from '../features/rooms/RoomsPanel';
import { useRooms } from '../features/rooms/useRooms';
import { WebSocketPanel } from '../features/websocket/WebSocketPanel';
import { useGatewayWebSocket } from '../features/websocket/useGatewayWebSocket';
import { DEFAULT_BASE_URL } from '../lib/config';
import { requestGateway } from '../lib/gatewayClient';
import type { ResponseState } from '../types/api';

export default function Home() {
  const [baseUrl, setBaseUrl] = useState<string>(
    process.env.NEXT_PUBLIC_GATEWAY_URL || DEFAULT_BASE_URL
  );
  const [response, setResponse] = useState<ResponseState | null>(null);

  const updateResponse = (
    title: string,
    result: { status: number; ok: boolean; error?: string; data: unknown }
  ) => {
    setResponse({
      title,
      status: result.status,
      ok: result.ok,
      error: result.error,
      payload: result.data
    });
  };

  const auth = useAuth({ baseUrl, onResponse: updateResponse });
  const rooms = useRooms({ baseUrl, token: auth.token, onResponse: updateResponse });
  const websocket = useGatewayWebSocket({ baseUrl, token: auth.token });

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

  const handleHealthCheck = async () => {
    const result = await requestGateway<Record<string, unknown>>(baseUrl, '/', {
      method: 'GET'
    });
    updateResponse('Gateway root check', result);
  };

  return (
    <Page>
      <Header
        left={
          <>
            <p className="eyebrow">Gateway Admin</p>
            <h1>Gateway management &amp; smoke tests</h1>
            <p className="subtitle">
              Use these tools to validate the Gateway API, create users, manage rooms, and
              run quick smoke tests for the backend.
            </p>
            <div className="actions">
              <Button variant="primary" onClick={handleHealthCheck}>
                Run root check
              </Button>
              <Button variant="ghost" onClick={rooms.handleRoomList}>
                Refresh rooms
              </Button>
            </div>
          </>
        }
        right={
          <div className="card">
            <h2>Gateway connection</h2>
            <Field
              label="Base URL"
              type="text"
              value={baseUrl}
              onChange={(event) => setBaseUrl(event.target.value)}
              placeholder="http://localhost:3000"
            />
            <Field
              label="JWT token"
              type="text"
              value={auth.token}
              onChange={(event) => auth.setToken(event.target.value)}
              placeholder="Paste token from login"
            />
            <p className="hint">Set NEXT_PUBLIC_GATEWAY_URL to prefill the base URL.</p>
          </div>
        }
      />

      <AuthPanel
        registerForm={auth.registerForm}
        setRegisterForm={auth.setRegisterForm}
        loginForm={auth.loginForm}
        setLoginForm={auth.setLoginForm}
        displayNameForm={auth.displayNameForm}
        setDisplayNameForm={auth.setDisplayNameForm}
        onRegister={auth.handleRegister}
        onLogin={auth.handleLogin}
        onLogout={auth.handleLogout}
        onDisplayNameUpdate={auth.handleDisplayNameUpdate}
      />

      <RoomsPanel
        rooms={rooms.rooms}
        roomForm={rooms.roomForm}
        setRoomForm={rooms.setRoomForm}
        addUsersForm={rooms.addUsersForm}
        setAddUsersForm={rooms.setAddUsersForm}
        enterRoomForm={rooms.enterRoomForm}
        setEnterRoomForm={rooms.setEnterRoomForm}
        leaveRoomForm={rooms.leaveRoomForm}
        setLeaveRoomForm={rooms.setLeaveRoomForm}
        startRoomForm={rooms.startRoomForm}
        setStartRoomForm={rooms.setStartRoomForm}
        onCreateRoom={rooms.handleRoomCreate}
        onAddUsers={rooms.handleRoomAddUsers}
        onEnterRoom={rooms.handleEnterRoom}
        onLeaveRoom={rooms.handleLeaveRoom}
        onStartRoom={rooms.handleStartRoom}
        onReloadRooms={rooms.handleRoomList}
      />

      <WebSocketPanel
        status={websocket.status}
        messages={websocket.messages}
        form={websocket.form}
        setForm={websocket.setForm}
        onConnect={websocket.connect}
        onDisconnect={websocket.disconnect}
        // onJoinRoom={websocket.joinRoom}
        // onLeaveRoom={websocket.leaveRoom}
        // onJoinRooms={websocket.joinRooms}
        onGetReady={websocket.getReady}
        onClearMessages={websocket.clearMessages}
      />

      <Panel
        title="Latest response"
        description="Inspect the most recent Gateway API response."
        badge={response?.title ? <span className="badge">{response.title}</span> : null}
      >
        <pre className="response">{formattedResponse || 'No response yet.'}</pre>
      </Panel>
    </Page>
  );
}
