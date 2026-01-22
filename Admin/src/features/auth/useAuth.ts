import { useState } from 'react';
import { postGateway, putGateway } from '../../lib/gatewayClient';
import type { RequestResult } from '../../lib/gatewayClient';
import type { DisplayNameFormState, LoginFormState, RegisterFormState } from './auth.types';

export type UseAuthOptions = {
  baseUrl: string;
  onResponse: (title: string, result: RequestResult<unknown>) => void;
};

export function useAuth({ baseUrl, onResponse }: UseAuthOptions) {
  const [token, setToken] = useState('');
  const [registerForm, setRegisterForm] = useState<RegisterFormState>({
    userId: '',
    password: '',
    displayName: ''
  });
  const [loginForm, setLoginForm] = useState<LoginFormState>({
    userId: '',
    password: ''
  });
  const [displayNameForm, setDisplayNameForm] = useState<DisplayNameFormState>({
    userId: '',
    displayName: ''
  });

  const handleRegister = async () => {
    const result = await postGateway<{ message: string; userId: number }>(
      baseUrl,
      '/auth/register',
      {
        user_id: registerForm.userId,
        password: registerForm.password,
        display_name: registerForm.displayName || undefined
      }
    );
    onResponse('Register user', result);
  };

  const handleLogin = async () => {
    const result = await postGateway<{ token: string }>(baseUrl, '/auth/login', {
      user_id: loginForm.userId,
      password: loginForm.password
    });
    onResponse('Login', result);
    if (result.ok && result.data?.token) {
      setToken(result.data.token);
    }
  };

  const handleLogout = async () => {
    const result = await postGateway<{ message: string }>(baseUrl, '/auth/logout', {}, token);
    onResponse('Logout', result);
  };

  const handleDisplayNameUpdate = async () => {
    const result = await putGateway<{ message: string }>(baseUrl, '/auth/display-name', {
      user_id: displayNameForm.userId,
      display_name: displayNameForm.displayName
    });
    onResponse('Update display name', result);
  };

  return {
    token,
    setToken,
    registerForm,
    setRegisterForm,
    loginForm,
    setLoginForm,
    displayNameForm,
    setDisplayNameForm,
    handleRegister,
    handleLogin,
    handleLogout,
    handleDisplayNameUpdate
  };
}
