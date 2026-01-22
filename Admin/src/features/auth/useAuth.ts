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
    userName: '',
    password: '',
    displayName: ''
  });
  const [loginForm, setLoginForm] = useState<LoginFormState>({
    userName: '',
    password: ''
  });
  const [displayNameForm, setDisplayNameForm] = useState<DisplayNameFormState>({
    userName: '',
    displayName: ''
  });

  const handleRegister = async () => {
    const result = await postGateway<{ message: string; user_name: string }>(
      baseUrl,
      '/auth/register',
      {
        user_name: registerForm.userName,
        password: registerForm.password,
        display_name: registerForm.displayName || undefined
      }
    );
    onResponse('Register user', result);
  };

  const handleLogin = async () => {
    const result = await postGateway<{ token: string }>(baseUrl, '/auth/login', {
      user_name: loginForm.userName,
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
      user_name: displayNameForm.userName,
      display_name: displayNameForm.displayName
    }, token);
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
