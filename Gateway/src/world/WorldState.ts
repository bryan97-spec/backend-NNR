export enum WorldState {
    Invalid = 0,
    InitializingSharedState = 1,
    InitializingWorldLogicCore = 2,
    InitPlayers = 3,
    Running = 4,
    Paused = 5,
    Ending = 6,
    Finished = 7,
    ShuttingDown = 8
}