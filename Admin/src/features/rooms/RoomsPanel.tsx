import { Button } from '../../components/common/Button';
import { Field } from '../../components/common/Field';
import { Panel } from '../../components/layout/Panel';
import type { GatewayRoom } from '../../types/api';
import { RoomForm } from './RoomForm';
import type { RoomAddUsersFormState, RoomFormState } from './rooms.types';

export type RoomsPanelProps = {
  rooms: GatewayRoom[];
  roomForm: RoomFormState;
  setRoomForm: (value: RoomFormState) => void;
  addUsersForm: RoomAddUsersFormState;
  setAddUsersForm: (value: RoomAddUsersFormState) => void;
  onCreateRoom: () => void;
  onAddUsers: () => void;
  onReloadRooms: () => void;
};

export function RoomsPanel({
  rooms,
  roomForm,
  setRoomForm,
  addUsersForm,
  setAddUsersForm,
  onCreateRoom,
  onAddUsers,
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
            label="User IDs (comma separated)"
            type="text"
            value={addUsersForm.userIds}
            onChange={(event) =>
              setAddUsersForm({ ...addUsersForm, userIds: event.target.value })
            }
            placeholder="1, 2, 3"
          />
          <Button variant="primary" onClick={onAddUsers}>
            Add users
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
                    {room.users?.map((user) => user.user_id).join(', ') || 'None'}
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
