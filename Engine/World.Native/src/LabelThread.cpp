#include "LabelThread.h"
#include "WorldLogicCore.h"

#ifdef SERVER_PACKAGE

LabelThread::LabelThread(WorldLogicCore& core, int tick_milliseconds)
    : _core(core), _tick_milliseconds(tick_milliseconds)
{

}

void LabelThread::run()
{
    LabelThreadToken token;
    using clock = std::chrono::steady_clock;
    auto next_tick = clock::now();

    while (_running.load(std::memory_order_acquire)) {
        const GameState state = _core.shared_state.ReadGameState();
        if (state == GameState::Running) {
            
        }
        else {
            std::this_thread::sleep_for(std::chrono::milliseconds(50));
            continue;
        }

        _core.shared_state._publishLabelPos(_core.CalculateLabelPos(token), token);

        next_tick += std::chrono::milliseconds(_tick_milliseconds);
        std::this_thread::sleep_until(next_tick);
    }
}

#endif // SERVER_PACKAGE
