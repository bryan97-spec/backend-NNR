export enum WorldState {
    Invalid = 0,
    InitializingSharedState = 1,
    InitPlayers = 2,
    InitializingWorldLogicCore = 3,
    Running = 4,
    Paused = 5,
    Ending = 6,
    Finished = 7,
    ShuttingDown = 8
}