export const WsCloseCode = {
  NORMAL: 1000,
  POLICY_VIOLATION: 1008,
  INTERNAL_ERROR: 1011,
  TRY_AGAIN_LATER: 1013
} as const;

export type WsCloseCode =
  typeof WsCloseCode[keyof typeof WsCloseCode];