import { Button } from '../../components/common/Button';
import { Field } from '../../components/common/Field';
import type { DisplayNameFormState, LoginFormState, RegisterFormState } from './auth.types';

export type AuthPanelProps = {
  registerForm: RegisterFormState;
  setRegisterForm: (value: RegisterFormState) => void;
  loginForm: LoginFormState;
  setLoginForm: (value: LoginFormState) => void;
  displayNameForm: DisplayNameFormState;
  setDisplayNameForm: (value: DisplayNameFormState) => void;
  onRegister: () => void;
  onLogin: () => void;
  onLogout: () => void;
  onDisplayNameUpdate: () => void;
};

export function AuthPanel({
  registerForm,
  setRegisterForm,
  loginForm,
  setLoginForm,
  displayNameForm,
  setDisplayNameForm,
  onRegister,
  onLogin,
  onLogout,
  onDisplayNameUpdate
}: AuthPanelProps) {
  return (
    <section className="grid">
      <article>
        <h3>Register user</h3>
        <Field
          label="User name"
          type="text"
          value={registerForm.userName}
          onChange={(event) =>
            setRegisterForm({ ...registerForm, userName: event.target.value })
          }
        />
        <Field
          label="Password"
          type="password"
          value={registerForm.password}
          onChange={(event) =>
            setRegisterForm({ ...registerForm, password: event.target.value })
          }
        />
        <Field
          label="Display name"
          type="text"
          value={registerForm.displayName}
          onChange={(event) =>
            setRegisterForm({ ...registerForm, displayName: event.target.value })
          }
        />
        <Button variant="primary" onClick={onRegister}>
          Create user
        </Button>
      </article>

      <article>
        <h3>Login / Logout</h3>
        <Field
          label="User name"
          type="text"
          value={loginForm.userName}
          onChange={(event) => setLoginForm({ ...loginForm, userName: event.target.value })}
        />
        <Field
          label="Password"
          type="password"
          value={loginForm.password}
          onChange={(event) =>
            setLoginForm({ ...loginForm, password: event.target.value })
          }
        />
        <div className="stack">
          <Button variant="primary" onClick={onLogin}>
            Login
          </Button>
          <Button variant="ghost" onClick={onLogout}>
            Logout
          </Button>
        </div>
      </article>

      <article>
        <h3>Update display name</h3>
        <Field
          label="User name"
          type="text"
          value={displayNameForm.userName}
          onChange={(event) =>
            setDisplayNameForm({ ...displayNameForm, userName: event.target.value })
          }
        />
        <Field
          label="New display name"
          type="text"
          value={displayNameForm.displayName}
          onChange={(event) =>
            setDisplayNameForm({ ...displayNameForm, displayName: event.target.value })
          }
        />
        <Button variant="primary" onClick={onDisplayNameUpdate}>
          Update name
        </Button>
      </article>
    </section>
  );
}
