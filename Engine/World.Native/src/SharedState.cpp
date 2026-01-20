#include "SharedState.h"
#include "ReadOnlyWrapper.h"
#include "ActionManager.h"
#include <optional>
#include <atomic>

// ===== READ APIs =====

ThreadReadOnly<SharedState::WorldData>
SharedState::ReadWorld() const
{
    auto p = std::atomic_load_explicit(&_world_ptr, std::memory_order_acquire);
    return ThreadReadOnly<SharedState::WorldData>(std::move(p));
}

ThreadReadOnly<SharedState::ArmyData>
SharedState::ReadArmyAvailable() const
{
    auto p = std::atomic_load_explicit(&_player_armies_available_ptr, std::memory_order_acquire);
    return ThreadReadOnly<SharedState::ArmyData>(std::move(p));
}

ThreadReadOnly<SharedState::ArmyData>
SharedState::ReadArmyOutside() const
{
    auto p = std::atomic_load_explicit(&_player_armies_outside_ptr, std::memory_order_acquire);
    return ThreadReadOnly<SharedState::ArmyData>(std::move(p));
}

ThreadReadOnly<SharedState::BoundaryKeySet>
SharedState::ReadKeys() const
{
    auto p = std::atomic_load_explicit(&_keys_ptr, std::memory_order_acquire);
    return ThreadReadOnly<SharedState::BoundaryKeySet>(std::move(p));
}

ThreadReadOnly<SharedState::ActionData>
SharedState::ConsumeTickActions()
{
    auto p = std::atomic_exchange_explicit(&_tick_actions,
        std::shared_ptr<const ActionData>{},
        std::memory_order_acq_rel);
    return ThreadReadOnly<SharedState::ActionData>(std::move(p));
}

ThreadReadOnly<SharedState::LabelPosData>
SharedState::ReadLabelPos() const
{
    auto p = std::atomic_load_explicit(&_label_pos, std::memory_order_acquire);
    return ThreadReadOnly<SharedState::LabelPosData>(std::move(p));
}

ThreadReadOnly<SharedState::TerritoryData>
SharedState::ReadPlayerTerritories() const
{
    auto p = std::atomic_load_explicit(&_player_territories, std::memory_order_acquire);
    return ThreadReadOnly<SharedState::TerritoryData>(std::move(p));
}

GameState SharedState::ReadGameState() const
{
    return _game_state.load(std::memory_order_acquire);
}

void SharedState::SetGameState(GameState state)
{
    _game_state.store(state, std::memory_order_release);
}

int SharedState::ReadTick() const
{
    return _tick_counter.load(std::memory_order_acquire);
}

// ===== WRITE APIs (friend only) =====

void SharedState::_publishWorld(const WorldData& data, AllowInTickThread)
{
    if (data.size() == 0) {
        int a = 1;
    }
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




void SharedState::_incrementTick(AllowInTickThread)
{
    _tick_counter.fetch_add(1, std::memory_order_release);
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
        // Take first element
        auto consumed = std::make_shared<TickBoundaryActions>(
            std::move(cur->front())
        );

        // Create next state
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

        // cur is updated automatically on CAS failure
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
        // Take first element
        auto consumed = std::make_shared<TickBoundaryActions>(
            std::move(cur->front())
        );

        // Create next state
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

        // cur is updated automatically on CAS failure
    }

    return nullptr;
}
#endif // !SERVER_PACKAGE
