#pragma once

#include <atomic>
#include <deque>
#include <memory>
#include <optional>
#include <unordered_set>
#include <vector>

#include "ReadOnlyWrapper.h"
#include "LabelThread.h"
#include "ActionManager.h"

// ================= enums =================

enum class GameState : uint8_t
{
    Invalid = 0,
    InitializingSharedState,
    InitPlayers,
    InitializingWorldLogicCore,
    Running,
    Paused,
    Ending,
    Finished,
    ShuttingDown
};

constexpr int BOUNDARY_QUEUE_SIZE = 10;

// ================= SharedState =================

class SharedState {
public:
    using WorldData = std::vector<uint8_t>;
    using ArmyData = std::vector<int>;
    using TerritoryData = std::vector<int>;
    using BoundaryKeySet = std::unordered_set<uint16_t>;
    using ActionData = std::vector<PlayerAction>;
    using LabelPosData = std::vector<LabelPos>;
    using TickBoundaryActionData = std::deque<TickBoundaryActions>;

    // ===== READ APIs =====
    ThreadReadOnly<WorldData>      ReadWorld() const;
    ThreadReadOnly<ArmyData>       ReadArmyAvailable() const;
    ThreadReadOnly<ArmyData>       ReadArmyOutside() const;
    ThreadReadOnly<BoundaryKeySet> ReadKeys() const;
    ThreadReadOnly<ActionData>     ConsumeTickActions();
    ThreadReadOnly<LabelPosData>   ReadLabelPos() const;
    ThreadReadOnly<TerritoryData>  ReadPlayerTerritories() const;

    GameState ReadGameState() const;
    void SetGameState(GameState state);

    void PublishTickActions(const ActionData& actions);

#ifndef SERVER_PACKAGE
    void PublishBoundaryActions(std::vector<PlayerAction> actions);
#endif

#ifdef SERVER_PACKAGE
    std::shared_ptr<const TickBoundaryActions> ConsumeTickBoundaryActions();
#else
    std::shared_ptr<const TickBoundaryActions> ConsumeTickBoundaryActions(AllowInTickThread);
#endif

    int ReadTick() const;

private:
    // ===== WRITE APIs (friend only) =====
    void _publishWorld(const WorldData& data, AllowInTickThread);
    void _publishPlayerArmiesAvailable(const ArmyData& army_available, AllowInTickThread);
    void _publishPlayerArmiesOutside(const ArmyData& army_available, AllowInTickThread);
    void _publishKeys(const BoundaryKeySet& keys, AllowInTickThread);
    void _publishLabelPos(const LabelPosData& pos, AllowInLabelThread);
    void _publishPlayerTerritories(const TerritoryData& playerTerritories, AllowInTickThread);

#ifdef SERVER_PACKAGE
    void _publishBoundaryActions(std::vector<PlayerAction> actions, AllowInTickThread);
#endif



    void _incrementTick(AllowInTickThread);

private:
    std::atomic<GameState> _game_state{ GameState::InitializingSharedState };
    std::atomic<int> _tick_counter{ 0 };

    std::shared_ptr<const WorldData> _world_ptr{ std::make_shared<WorldData>() };
    std::shared_ptr<const BoundaryKeySet> _keys_ptr{ std::make_shared<BoundaryKeySet>() };
    std::shared_ptr<const ArmyData> _player_armies_available_ptr{ std::make_shared<ArmyData>() };
    std::shared_ptr<const ArmyData> _player_armies_outside_ptr{ std::make_shared<ArmyData>() };
    std::shared_ptr<const ActionData> _tick_actions{ std::make_shared<ActionData>() };
    std::shared_ptr<const TickBoundaryActionData> _boundary_actions{ std::make_shared<TickBoundaryActionData>() };
    std::shared_ptr<const LabelPosData> _label_pos{ std::make_shared<LabelPosData>() };
    std::shared_ptr<const TerritoryData> _player_territories{ std::make_shared<TerritoryData>() };

    friend class TickThread;
    friend class LabelThread;
};
