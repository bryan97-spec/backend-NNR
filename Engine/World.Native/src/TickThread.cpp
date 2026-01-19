#include "TickThread.h"
#include "WorldLogicCore.h"

TickThread::TickThread(WorldLogicCore& core, int tick_milliseconds)
    : _core(core)
    , _tick_milliseconds(tick_milliseconds)
{
}

// ==============================
// Tick ID handling
// ==============================

int TickThread::_increaseTickId()
{
    TickThreadToken token;

    ++_tick_id;

    _core.SetTickId(token, _tick_id);
    return _tick_id;
}

// ==============================
// Main loop
// ==============================

void TickThread::run()
{
    TickThreadToken token;
    _core.PreparePlayers(token);

    using clock = std::chrono::steady_clock;
    auto next_tick = clock::now();

#ifdef SERVER_PACKAGE
_core.shared_state._publishPlayerTerritories(_core.territories.GetTerritories(token), token);

    // Initial publish (move)
    _core.shared_state._publishPlayers(
        _core.GetPlayers(token),
        token
    );

#endif


    _core.shared_state._publishKeys(_core.boundary_manager._getBoundaryKeys(), token);
    _core.shared_state._publishWorld(_core.world_data_vector, token);

    _core.shared_state.SetGameState(GameState::Running);

    // ==============================
    // Tick loop
    // ==============================
    while (_running.load(std::memory_order_acquire)) {
        _increaseTickId();
        _core.shared_state._publishTickId(token, _tick_id);
#ifdef SERVER_PACKAGE
        _core.ServerTick(token);
#else
        _core.ClientTick(token);
#endif

        // ---- tick timing ----
        next_tick += std::chrono::milliseconds(_tick_milliseconds);
        std::this_thread::sleep_until(next_tick);

#ifdef SERVER_PACKAGE
        _core.shared_state._publishBoundaryActions(_core.TakeBoundaryActionQueue(token), token);
        _core.shared_state._publishPlayerArmiesAvailable(_core.armies.GetArmiesAvailable(token), token);
        _core.shared_state._publishPlayerArmiesOutside(_core.armies.GetArmiesOutside(token), token);
        _core.shared_state._publishPlayerTerritories(_core.territories.GetTerritories(token), token);
#endif // SERVER_PACKAGE

        _core.shared_state._publishKeys(_core.boundary_manager._getBoundaryKeys(), token);
        _core.shared_state._publishWorld(_core.world_data_vector, token);

#ifndef SERVER_PACKAGE
        // ===== CLIENT-only =====
        _core.shared_state._publishBoundaries(
            _core.boundary_manager.GetBoundaries(token),
            token
        );
#endif // !SERVER_PACKAGE

#ifdef SERVER_PACKAGE
        _core.shared_state._publishPlayers(
            _core.GetPlayers(token),
            token
        );
#endif
    }
}
