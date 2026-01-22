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
        label="User IDs (comma separated)"
        type="text"
        value={form.userIds}
        onChange={(event) => onChange({ ...form, userIds: event.target.value })}
        placeholder="1, 2, 3"
      />
      <Button variant="primary" onClick={onSubmit}>
        Create room
      </Button>
    </article>
  );
}
