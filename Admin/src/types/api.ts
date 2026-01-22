export type GatewayRoom = {
  id: number;
  name: string;
  users?: { id: number; user_name: string }[];
};

export type ResponseState = {
  title: string;
  payload: unknown;
  status?: number;
  ok?: boolean;
  error?: string;
};
