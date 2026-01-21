export type GatewayRoom = {
  id: number;
  name: string;
  users?: { id: number; user_id: string }[];
};

type RequestResult<T> = {
  ok: boolean;
  status: number;
  data: T | null;
  error?: string;
};

const toJson = async <T>(response: Response): Promise<T | null> => {
  const text = await response.text();
  if (!text) {
    return null;
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
};

const buildHeaders = (token?: string): HeadersInit => {
  const headers: HeadersInit = {
    'Content-Type': 'application/json'
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
};

export const requestGateway = async <T>(
  baseUrl: string,
  path: string,
  options: RequestInit = {}
): Promise<RequestResult<T>> => {
  const response = await fetch(`${baseUrl}${path}`, options);
  const data = await toJson<T>(response);
  if (!response.ok) {
    const message =
      (data as { message?: string } | null)?.message ||
      response.statusText ||
      'Request failed';
    return { ok: false, status: response.status, data, error: message };
  }
  return { ok: true, status: response.status, data };
};

export const postGateway = <T>(
  baseUrl: string,
  path: string,
  body: Record<string, unknown>,
  token?: string
) =>
  requestGateway<T>(baseUrl, path, {
    method: 'POST',
    headers: buildHeaders(token),
    body: JSON.stringify(body)
  });

export const putGateway = <T>(
  baseUrl: string,
  path: string,
  body: Record<string, unknown>,
  token?: string
) =>
  requestGateway<T>(baseUrl, path, {
    method: 'PUT',
    headers: buildHeaders(token),
    body: JSON.stringify(body)
  });

export const getGateway = <T>(baseUrl: string, path: string, token?: string) =>
  requestGateway<T>(baseUrl, path, {
    method: 'GET',
    headers: buildHeaders(token)
  });
