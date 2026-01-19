#pragma once

#include <atomic>
#include <deque>
#include <memory>
#include <optional>
#include <unordered_set>
#include <vector>

#include "LabelThread.h"
#include "ActionManager.h"

constexpr int BOUNDARY_QUEUE_SIZE = 10;

using namespace datatypes;

// ================= SharedState =================
class SharedState {
public:
    // ===== READ APIs =====
    ThreadReadOnly<PlayersData>      ReadPlayers() const;
    ThreadReadOnly<WorldData>      ReadWorld() const;
    ThreadReadOnly<ArmyData>       ReadArmyAvailable() const;
    ThreadReadOnly<ArmyData>       ReadArmyOutside() const;
    ThreadReadOnly<BoundaryKeySet> ReadKeys() const;
    ThreadReadOnly<ActionData>     ConsumeTickActions();
    ThreadReadOnly<LabelPosData>   ReadLabelPos() const;
    ThreadReadOnly<TerritoryData>  ReadPlayerTerritories() const;

#ifndef SERVER_PACKAGE
    ThreadReadOnly<BoundaryData>     ReadBoundaries() const;
#endif

    GameState ReadGameState() const;
    void SetGameState(GameState state);

    // Actions: unchanged
    void PublishTickActions(const ActionData& actions);

#ifndef SERVER_PACKAGE
    void PublishBoundaryActions(std::vector<PlayerAction> actions);
#endif

#ifdef SERVER_PACKAGE
    std::shared_ptr<const TickBoundaryActions> ConsumeTickBoundaryActions();
#else
    std::shared_ptr<const TickBoundaryActions> ConsumeTickBoundaryActions(AllowInTickThread);
#endif

    int ReadTickId() const;

private:
    // ===== WRITE APIs (friend only) =====
    void _publishWorld(const WorldData& data, AllowInTickThread);
    void _publishPlayerArmiesAvailable(const ArmyData& army_available, AllowInTickThread);
    void _publishPlayerArmiesOutside(const ArmyData& army_available, AllowInTickThread);
    void _publishKeys(const BoundaryKeySet& keys, AllowInTickThread);
    void _publishLabelPos(const LabelPosData& pos, AllowInLabelThread);
    void _publishPlayerTerritories(const TerritoryData& playerTerritories, AllowInTickThread);
    void _publishPlayers(const PlayersData& data, AllowInTickThread);

#ifdef SERVER_PACKAGE
    void _publishBoundaryActions(std::vector<PlayerAction> actions, AllowInTickThread);
#endif

#ifndef SERVER_PACKAGE
    void _publishBoundaries(const BoundaryData& boundaries, AllowInTickThread);
#endif
    void _publishTickId(AllowInTickThread, int tick_id);

private:
    std::atomic<GameState> _game_state{ GameState::Initializing };

    // tick id
    std::shared_ptr<int> _tick_id{ std::make_shared<int>(0) };

    std::shared_ptr<const WorldData> _world_ptr{ std::make_shared<WorldData>() };
    std::shared_ptr<const BoundaryKeySet> _keys_ptr{ std::make_shared<BoundaryKeySet>() };
    std::shared_ptr<const ArmyData> _player_armies_available_ptr{ std::make_shared<ArmyData>() };
    std::shared_ptr<const ArmyData> _player_armies_outside_ptr{ std::make_shared<ArmyData>() };

    std::shared_ptr<const PlayersData>     _players_ptr{ std::make_shared<PlayersData>() };

#ifndef SERVER_PACKAGE
    std::shared_ptr<const BoundaryData>    _boundaries_ptr{ std::make_shared<BoundaryData>() };
#endif

    // Actions: unchanged
    std::shared_ptr<const ActionData> _tick_actions{ std::make_shared<ActionData>() };
    std::shared_ptr<const TickBoundaryActionData> _boundary_actions{ std::make_shared<TickBoundaryActionData>() };
    std::shared_ptr<const LabelPosData> _label_pos{ std::make_shared<LabelPosData>() };
    std::shared_ptr<const TerritoryData> _player_territories{ std::make_shared<TerritoryData>() };

    std::atomic<int> _tick_counter{ 0 };

    friend class TickThread;
    friend class LabelThread;
};
