import { Button } from '../../components/common/Button';
import { CodeBlock } from '../../components/common/CodeBlock';
import { Field } from '../../components/common/Field';
import type { WebSocketFormState, WebSocketStatus } from './websocket.types';

export type WebSocketPanelProps = {
  status: WebSocketStatus;
  messages: string[];
  form: WebSocketFormState;
  setForm: (value: WebSocketFormState) => void;
  onConnect: () => void;
  onDisconnect: () => void;
  // onJoinRoom: () => void;
  // onLeaveRoom: () => void;
  // onJoinRooms: () => void;
  onGetReady: () => void;
  onClearMessages: () => void;
};

export function WebSocketPanel({
  status,
  messages,
  form,
  setForm,
  onConnect,
  onDisconnect,
  // onJoinRoom,
  // onLeaveRoom,
  // onJoinRooms,
  onGetReady: onEnterWorld,
  onClearMessages
}: WebSocketPanelProps) {
  return (
    <section className="grid">
      <article>
        <h3>WebSocket tester</h3>
        <Field
          label="WebSocket URL (optional override)"
          type="text"
          value={form.urlOverride}
          onChange={(event) => setForm({ ...form, urlOverride: event.target.value })}
          placeholder="ws://localhost:3001/ws?token=..."
        />
        <div className="actions">
          <Button variant="primary" onClick={onConnect}>
            Connect
          </Button>
          <Button variant="ghost" onClick={onDisconnect}>
            Disconnect
          </Button>
        </div>
        <p className="hint">Status: {status}</p>
        <Field
          label="Room ID"
          type="text"
          value={form.roomId}
          onChange={(event) => setForm({ ...form, roomId: event.target.value })}
          placeholder="Room id for join/leave"
        />
        <Field
          label="Room IDs (comma separated)"
          type="text"
          value={form.roomIds}
          onChange={(event) => setForm({ ...form, roomIds: event.target.value })}
          placeholder="1, 2, 3"
        />
        <div className="actions">
          {/* <Button variant="primary" onClick={onJoinRoom}>
            Join room
          </Button>
          <Button variant="ghost" onClick={onLeaveRoom}>
            Leave room
          </Button>
          <Button variant="ghost" onClick={onJoinRooms}>
            Join rooms
          </Button> */}
          <Button variant="ghost" onClick={onEnterWorld}>
            Enter world
          </Button>
        </div>
        <div className="card">
          <h4>WebSocket log</h4>
          <CodeBlock>
            {messages.length
              ? messages.slice(-10).join('\n\n')
              : 'No messages yet.'}
          </CodeBlock>
          <Button variant="ghost" onClick={onClearMessages}>
            Clear log
          </Button>
        </div>
      </article>
    </section>
  );
}
