#include "TickThread.h"
#include "WorldLogicCore.h"


TickThread::TickThread(WorldLogicCore& core, int tick_milliseconds)
    : _core(core), _tick_milliseconds(tick_milliseconds)
{
    
}

void TickThread::run()
{
    TickThreadToken token;
    _core.PreparePlayers(token);

    using clock = std::chrono::steady_clock;
    auto next_tick = clock::now();

#ifdef SERVER_PACKAGE
    _core.shared_state._publishPlayerTerritories(_core.territories.GetTerritories(token), token);
#endif // SERVER_PACKAGE

    _core.shared_state._publishKeys(_core.boundary_manager._getBoundaryKeys(), token);
    _core.shared_state._publishWorld(_core.world_data_vector, token);

    _core.shared_state.SetGameState(GameState::Running);

    while (_running.load(std::memory_order_acquire)) {
#ifdef SERVER_PACKAGE
        _core.ServerTick(token);
#else
        _core.ClientTick(token);
#endif // SERVER_PACKAGE


        next_tick += std::chrono::milliseconds(_tick_milliseconds);
        std::this_thread::sleep_until(next_tick);

#ifdef SERVER_PACKAGE
        _core.shared_state._publishBoundaryActions(_core.GetBoundaryActionQueue(token), token);
        _core.shared_state._publishPlayerArmiesAvailable(_core.armies.GetArmiesAvailable(token), token);
        _core.shared_state._publishPlayerArmiesOutside(_core.armies.GetArmiesOutside(token), token);
        _core.shared_state._publishPlayerTerritories(_core.territories.GetTerritories(token), token);
#endif // SERVER_PACKAGE

        
        _core.shared_state._publishKeys(_core.boundary_manager._getBoundaryKeys(), token);
        _core.shared_state._publishWorld(_core.world_data_vector, token);
        _core.shared_state._incrementTick(token);
    }
}
