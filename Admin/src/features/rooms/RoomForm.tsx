import { Button } from '../../components/common/Button';
import { Field } from '../../components/common/Field';
import type { RoomFormState } from './rooms.types';

export type RoomFormProps = {
  form: RoomFormState;
  onChange: (value: RoomFormState) => void;
  onSubmit: () => void;
};

export function RoomForm({ form, onChange, onSubmit }: RoomFormProps) {
  return (
    <article>
      <h3>Create room</h3>
      <Field
        label="Room name"
        type="text"
        value={form.name}
        onChange={(event) => onChange({ ...form, name: event.target.value })}
      />
      <Field
        label="User names (comma separated)"
        type="text"
        value={form.userNames}
        onChange={(event) => onChange({ ...form, userNames: event.target.value })}
        placeholder="alex, bri, cam"
      />
      <Field
        label="Width"
        type="number"
        value={form.width}
        onChange={(event) => onChange({ ...form, width: event.target.value })}
        placeholder="80"
      />
      <Field
        label="Height"
        type="number"
        value={form.height}
        onChange={(event) => onChange({ ...form, height: event.target.value })}
        placeholder="40"
      />
      <Field
        label="Map number"
        type="number"
        value={form.map_number}
        onChange={(event) => onChange({ ...form, map_number: event.target.value })}
        placeholder="1"
      />
      <Field
        label="Max players"
        type="number"
        value={form.max_players}
        onChange={(event) => onChange({ ...form, max_players: event.target.value })}
        placeholder="10"
      />
      <Field
        label="Speed"
        type="number"
        value={form.speed}
        onChange={(event) => onChange({ ...form, speed: event.target.value })}
        placeholder="1"
      />
      <Field
        label="Max minutes"
        type="number"
        value={form.max_mins}
        onChange={(event) => onChange({ ...form, max_mins: event.target.value })}
        placeholder="120"
      />
      <Field
        label="Army grow speed"
        type="number"
        value={form.army_grow_speed}
        onChange={(event) => onChange({ ...form, army_grow_speed: event.target.value })}
        placeholder="1"
      />
      <Field
        label="Initial army size"
        type="number"
        value={form.initial_army_size}
        onChange={(event) => onChange({ ...form, initial_army_size: event.target.value })}
        placeholder="100"
      />
      <Field
        label="Defense rate"
        type="number"
        value={form.defense_rate}
        onChange={(event) => onChange({ ...form, defense_rate: event.target.value })}
        placeholder="50"
      />
      <Field
        label="Defense base"
        type="number"
        value={form.defense_base}
        onChange={(event) => onChange({ ...form, defense_base: event.target.value })}
        placeholder="1"
      />
      <Field
        label="Background player"
        type="number"
        value={form.background_player}
        onChange={(event) => onChange({ ...form, background_player: event.target.value })}
        placeholder="0"
      />
      <Button variant="primary" onClick={onSubmit}>
        Create room
      </Button>
    </article>
  );
}
