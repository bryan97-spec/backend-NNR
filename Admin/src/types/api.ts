export type GatewayRoom = {
  id: number;
  name: string;
  start_time?: string | null;
  end_time?: string | null;
  started?: boolean | null;
  width?: number | null;
  height?: number | null;
  map_number?: number | null;
  max_players?: number | null;
  players_count?: number | null;
  speed?: number | null;
  max_mins?: number | null;
  army_grow_speed?: number | null;
  initial_army_size?: number | null;
  defense_rate?: number | null;
  defense_base?: number | null;
  background_player?: number | null;
  users?: { id: number; user_name: string }[];
};

export type ResponseState = {
  title: string;
  payload: unknown;
  status?: number;
  ok?: boolean;
  error?: string;
};
