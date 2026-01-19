#include "SharedState.h"
#include "ActionManager.h"

#include <atomic>
#include <optional>

// ===== READ APIs =====

ThreadReadOnly<WorldData>
SharedState::ReadWorld() const
{
    auto p = std::atomic_load_explicit(&_world_ptr, std::memory_order_acquire);
    return ThreadReadOnly<WorldData>(std::move(p));
}

ThreadReadOnly<PlayersData>
SharedState::ReadPlayers() const
{
    auto p = std::atomic_load_explicit(&_players_ptr, std::memory_order_acquire);
    return ThreadReadOnly<PlayersData>(std::move(p));
}

ThreadReadOnly<ArmyData>
SharedState::ReadArmyAvailable() const
{
    auto p = std::atomic_load_explicit(&_player_armies_available_ptr, std::memory_order_acquire);
    return ThreadReadOnly<ArmyData>(std::move(p));
}

ThreadReadOnly<ArmyData>
SharedState::ReadArmyOutside() const
{
    auto p = std::atomic_load_explicit(&_player_armies_outside_ptr, std::memory_order_acquire);
    return ThreadReadOnly<ArmyData>(std::move(p));
}

ThreadReadOnly<BoundaryKeySet>
SharedState::ReadKeys() const
{
    auto p = std::atomic_load_explicit(&_keys_ptr, std::memory_order_acquire);
    return ThreadReadOnly<BoundaryKeySet>(std::move(p));
}

ThreadReadOnly<ActionData>
SharedState::ConsumeTickActions()
{
    auto p = std::atomic_exchange_explicit(
        &_tick_actions,
        std::shared_ptr<const ActionData>{},
        std::memory_order_acq_rel
    );
    return ThreadReadOnly<ActionData>(std::move(p));
}

ThreadReadOnly<LabelPosData>
SharedState::ReadLabelPos() const
{
    auto p = std::atomic_load_explicit(&_label_pos, std::memory_order_acquire);
    return ThreadReadOnly<LabelPosData>(std::move(p));
}

ThreadReadOnly<TerritoryData>
SharedState::ReadPlayerTerritories() const
{
    auto p = std::atomic_load_explicit(&_player_territories, std::memory_order_acquire);
    return ThreadReadOnly<TerritoryData>(std::move(p));
}

#ifndef SERVER_PACKAGE
ThreadReadOnly<BoundaryData>
SharedState::ReadBoundaries() const
{
    auto p = std::atomic_load_explicit(&_boundaries_ptr, std::memory_order_acquire);
    return ThreadReadOnly<BoundaryData>(std::move(p));
}
#endif

GameState SharedState::ReadGameState() const
{
    return _game_state.load(std::memory_order_acquire);
}

void SharedState::SetGameState(GameState state)
{
    _game_state.store(state, std::memory_order_release);
}

int SharedState::ReadTickId() const
{
    auto p = std::atomic_load_explicit(&_tick_id, std::memory_order_acquire);
    return p ? *p : 0;
}

// ===== WRITE APIs (friend only) =====

void SharedState::_publishWorld(const WorldData& data, AllowInTickThread)
{
    auto next = std::make_shared<const WorldData>(data);
    std::atomic_store_explicit(&_world_ptr, next, std::memory_order_release);
}



void SharedState::_publishPlayerArmiesOutside(const ArmyData& army_available, AllowInTickThread)
{
    auto next = std::make_shared<const ArmyData>(army_available);
    std::atomic_store_explicit(&_player_armies_outside_ptr, next, std::memory_order_release);
}

void SharedState::_publishKeys(const BoundaryKeySet& keys, AllowInTickThread)
{
    auto next = std::make_shared<const BoundaryKeySet>(keys);
    std::atomic_store_explicit(&_keys_ptr, next, std::memory_order_release);
}

void SharedState::_publishLabelPos(const LabelPosData& pos, AllowInLabelThread)
{
    auto next = std::make_shared<const LabelPosData>(pos);
    std::atomic_store_explicit(&_label_pos, next, std::memory_order_release);
}

void SharedState::_publishPlayers(const PlayersData& data, AllowInTickThread)
{
    auto next = std::make_shared<const PlayersData>(data);
    std::atomic_store_explicit(&_players_ptr, next, std::memory_order_release);
}


#ifndef SERVER_PACKAGE
void SharedState::_publishBoundaries(const BoundaryData& boundaries, AllowInTickThread)
{
    auto next = std::make_shared<const BoundaryData>(boundaries);
    std::atomic_store_explicit(&_boundaries_ptr, std::move(next), std::memory_order_release);
}
#endif

void SharedState::_publishTickId(AllowInTickThread, int tick_id)
{
    auto next = std::make_shared<int>(tick_id);
    std::atomic_store_explicit(&_tick_id, std::move(next), std::memory_order_release);

    // Keep the client helper in sync (used by PublishBoundaryActions)
    _tick_counter.store(tick_id, std::memory_order_release);
}

// ===== Tick Actions (merge publish) =====

void SharedState::PublishTickActions(const ActionData& actions)
{
    if (actions.empty()) return;

    auto cur = std::atomic_load_explicit(&_tick_actions, std::memory_order_acquire);

    while (true) {
        auto next = std::make_shared<ActionData>();
        if (cur) next->insert(next->end(), cur->begin(), cur->end());
        next->insert(next->end(), actions.begin(), actions.end());

        auto desired = std::const_pointer_cast<const ActionData>(next);
        if (std::atomic_compare_exchange_weak_explicit(
            &_tick_actions,
            &cur,
            std::move(desired),
            std::memory_order_release,
            std::memory_order_acquire)) {
            return;
        }
    }
}

// ===== Boundary Actions =====

#ifdef SERVER_PACKAGE

void SharedState::_publishPlayerTerritories(const TerritoryData& playerTerritories, AllowInTickThread)
{
    auto next = std::make_shared<const TerritoryData>(playerTerritories);
    std::atomic_store_explicit(&_player_territories, next, std::memory_order_release);
}

void SharedState::_publishPlayerArmiesAvailable(const ArmyData& army_available, AllowInTickThread)
{
    auto next = std::make_shared<const ArmyData>(army_available);
    std::atomic_store_explicit(&_player_armies_available_ptr, next, std::memory_order_release);
}

void SharedState::_publishBoundaryActions(std::vector<PlayerAction> actions, AllowInTickThread)
{
    if (actions.empty()) return;

    const int tick = _tick_counter.load(std::memory_order_acquire);
    TickBoundaryActions entry{ tick, std::move(actions) };

    auto cur = std::atomic_load_explicit(&_boundary_actions, std::memory_order_acquire);

    while (true) {
        auto next = std::make_shared<TickBoundaryActionData>(*cur);

        if (next->size() >= BOUNDARY_QUEUE_SIZE)
            next->pop_front();

        next->push_back(std::move(entry));

        auto desired = std::const_pointer_cast<const TickBoundaryActionData>(next);
        if (std::atomic_compare_exchange_weak_explicit(
            &_boundary_actions,
            &cur,
            std::move(desired),
            std::memory_order_release,
            std::memory_order_acquire)) {
            return;
        }
    }
}

std::shared_ptr<const TickBoundaryActions>
SharedState::ConsumeTickBoundaryActions()
{
    auto cur = std::atomic_load_explicit(
        &_boundary_actions,
        std::memory_order_acquire
    );

    while (cur && !cur->empty())
    {
        auto consumed = std::make_shared<TickBoundaryActions>(
            std::move(cur->front())
        );

        auto next = std::make_shared<TickBoundaryActionData>(*cur);
        next->pop_front();

        auto desired =
            std::const_pointer_cast<const TickBoundaryActionData>(next);

        if (std::atomic_compare_exchange_weak_explicit(
            &_boundary_actions,
            &cur,
            desired,
            std::memory_order_release,
            std::memory_order_acquire))
        {
            return consumed;
        }
    }

    return nullptr;
}

#endif // SERVER_PACKAGE





#ifndef SERVER_PACKAGE
void SharedState::PublishBoundaryActions(std::vector<PlayerAction> actions)
{
    if (actions.empty()) return;

    const int tick = _tick_counter.load(std::memory_order_acquire) + 1;
    TickBoundaryActions entry{ tick, std::move(actions) };

    auto cur = std::atomic_load_explicit(&_boundary_actions, std::memory_order_acquire);

    while (true) {
        auto next = std::make_shared<TickBoundaryActionData>(*cur);

        if (next->size() >= BOUNDARY_QUEUE_SIZE)
            next->pop_front();

        next->push_back(std::move(entry));

        auto desired = std::const_pointer_cast<const TickBoundaryActionData>(next);
        if (std::atomic_compare_exchange_weak_explicit(
            &_boundary_actions,
            &cur,
            std::move(desired),
            std::memory_order_release,
            std::memory_order_acquire)) {
            return;
        }
    }
}

std::shared_ptr<const TickBoundaryActions>
SharedState::ConsumeTickBoundaryActions(AllowInTickThread)
{
    auto cur = std::atomic_load_explicit(
        &_boundary_actions,
        std::memory_order_acquire
    );

    while (cur && !cur->empty())
    {
        auto consumed = std::make_shared<TickBoundaryActions>(
            std::move(cur->front())
        );

        auto next = std::make_shared<TickBoundaryActionData>(*cur);
        next->pop_front();

        auto desired =
            std::const_pointer_cast<const TickBoundaryActionData>(next);

        if (std::atomic_compare_exchange_weak_explicit(
            &_boundary_actions,
            &cur,
            desired,
            std::memory_order_release,
            std::memory_order_acquire))
        {
            return consumed;
        }
    }

    return nullptr;
}


void SharedState::_publishBoundaries(
    const BoundaryData& boundaries,
    AllowInTickThread
)
{
    auto next = std::make_shared<const BoundaryData>(boundaries);
    std::atomic_store_explicit(
        &_boundaries_ptr,
        next,
        std::memory_order_release
    );
}


ThreadReadOnly<BoundaryData>
SharedState::ReadBoundaries() const
{
    auto p = std::atomic_load_explicit(
        &_boundaries_ptr,
        std::memory_order_acquire
    );

    return ThreadReadOnly<BoundaryData>(std::move(p));
}

#endif // !SERVER_PACKAGE
