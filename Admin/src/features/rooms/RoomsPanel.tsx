import { Button } from '../../components/common/Button';
import { Field } from '../../components/common/Field';
import { Panel } from '../../components/layout/Panel';
import type { GatewayRoom } from '../../types/api';
import { RoomForm } from './RoomForm';
import type {
  RoomAddUsersFormState,
  RoomEnterFormState,
  RoomFormState,
  RoomLeaveFormState
} from './rooms.types';

export type RoomsPanelProps = {
  rooms: GatewayRoom[];
  roomForm: RoomFormState;
  setRoomForm: (value: RoomFormState) => void;
  addUsersForm: RoomAddUsersFormState;
  setAddUsersForm: (value: RoomAddUsersFormState) => void;
  enterRoomForm: RoomEnterFormState;
  setEnterRoomForm: (value: RoomEnterFormState) => void;
  leaveRoomForm: RoomLeaveFormState;
  setLeaveRoomForm: (value: RoomLeaveFormState) => void;
  onCreateRoom: () => void;
  onAddUsers: () => void;
  onEnterRoom: () => void;
  onLeaveRoom: () => void;
  onReloadRooms: () => void;
};

export function RoomsPanel({
  rooms,
  roomForm,
  setRoomForm,
  addUsersForm,
  setAddUsersForm,
  enterRoomForm,
  setEnterRoomForm,
  leaveRoomForm,
  setLeaveRoomForm,
  onCreateRoom,
  onAddUsers,
  onEnterRoom,
  onLeaveRoom,
  onReloadRooms
}: RoomsPanelProps) {
  return (
    <>
      <section className="grid">
        <RoomForm form={roomForm} onChange={setRoomForm} onSubmit={onCreateRoom} />
        <article>
          <h3>Add users to room</h3>
          <Field
            label="Room ID"
            type="number"
            value={addUsersForm.roomId}
            onChange={(event) =>
              setAddUsersForm({ ...addUsersForm, roomId: event.target.value })
            }
          />
          <Field
            label="User names (comma separated)"
            type="text"
            value={addUsersForm.userNames}
            onChange={(event) =>
              setAddUsersForm({ ...addUsersForm, userNames: event.target.value })
            }
            placeholder="alex, bri, cam"
          />
          <Button variant="primary" onClick={onAddUsers}>
            Add users
          </Button>
        </article>
        <article>
          <h3>Enter room</h3>
          <Field
            label="Room ID"
            type="number"
            value={enterRoomForm.roomId}
            onChange={(event) =>
              setEnterRoomForm({ ...enterRoomForm, roomId: event.target.value })
            }
          />
          <Field
            label="User name"
            type="text"
            value={enterRoomForm.userName}
            onChange={(event) =>
              setEnterRoomForm({ ...enterRoomForm, userName: event.target.value })
            }
          />
          <Button variant="primary" onClick={onEnterRoom}>
            Enter room
          </Button>
        </article>
        <article>
          <h3>Leave room</h3>
          <Field
            label="Room ID"
            type="number"
            value={leaveRoomForm.roomId}
            onChange={(event) =>
              setLeaveRoomForm({ ...leaveRoomForm, roomId: event.target.value })
            }
          />
          <Button variant="primary" onClick={onLeaveRoom}>
            Leave room
          </Button>
        </article>
      </section>

      <Panel
        title="Rooms"
        description="Loaded rooms from Gateway /rooms endpoint."
        action={
          <Button variant="ghost" onClick={onReloadRooms}>
            Reload
          </Button>
        }
      >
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
                    {room.users?.map((user) => user.user_name).join(', ') || 'None'}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Panel>
    </>
  );
}
