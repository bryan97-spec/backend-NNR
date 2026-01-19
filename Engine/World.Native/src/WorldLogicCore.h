#pragma once

// =======================
// Standard Library
// =======================
#include <array>
#include <atomic>
#include <cstdint>
#include <iomanip>
#include <memory>
#include <queue>
#include <sstream>
#include <string>
#include <thread>
#include <unordered_map>
#include <vector>

// =======================
// Project Headers
// =======================
#include "SHA256.h"

#include "ActionManager.h"
#include "ArmyManager.h"
#include "BoundaryManager.h"
#include "HashThread.h"
#include "Player.h"
#include "PlayerNameRebuilder.h"
#include "SharedState.h"
#include "TerritoryManager.h"

// =======================
// Constants
// =======================
#define TICK_MILLISECONDS      40
#define ATTACK_REPEAT          1
#define BACKGROUND_PLAYER      0
#define LABEL_THREAD_HOP_COUNT 10

using namespace datatypes;

// ============================================================================
// WorldLogicCore
// ============================================================================
class WorldLogicCore
{
public:
    // =======================
    // Lifetime
    // =======================

#ifdef SERVER_PACKAGE
    WorldLogicCore(
        int w,
        int h,
        int player_count,
        int initial_army_size,
        int army_grow,
        int pixel_limit,
        int defense_rate,
        int defense_base,
        int background_player,
        int attack_repeat
    );
#else
    WorldLogicCore();
    void Initialize(
        int w,
        int h,
        int max_player_count,
        int initial_army_size,
        int army_grow,
        int pixel_limit,
        int defense_rate,
        int defense_base,
        int background_player,
        int attack_repeat
    );
#endif // !SERVER_PACKAGE

    ~WorldLogicCore();

    // =======================
    // Game logic classes
    // =======================
    ActionManager    action_manager;
    BoundaryManager  boundary_manager;

#ifdef SERVER_PACKAGE
    TerritoryManager territories;
    ArmyManager      armies;
#endif // SERVER_PACKAGE

    // =======================
    // SharedState between threads
    // =======================
    SharedState shared_state;

    // =======================
    // World Data
    // =======================
    WorldData world_data_vector;  // owner per cell

    /*
     * Public Interface
     */
    GameState StartWorld();
    void StopWorld();

    void InitPlayers(const std::vector<Player>& players);
    GameState GetGameState();

#ifndef SERVER_PACKAGE
    void AddBoundaryActions(ActionData actions);
#endif // !SERVER_PACKAGE

#ifndef SERVER_PACKAGE
    PlayerBoundaryMap GetAllBoundaries();
#endif // !SERVER_PACKAGE


    std::vector<uint8_t> GetNeighbours(uint8_t playerNo) const;
    PlayerId GetOwner(AxisPos x, AxisPos y) const;

#ifdef SERVER_PACKAGE
    ActionData ConsumeBoundaryPlayerActions();
#else
    ActionData ConsumeBoundaryPlayerActions(AllowInTickThread allowInTickThread);
#endif // SERVER_PACKAGE


#ifdef SERVER_PACKAGE
    

    void AddActions(ActionData actions);

    LabelPosData GetLabelPosSnapshotCopy();
    std::vector<int> GetTerritoriesSnapshotCopy();
    std::vector<int> GetArmiesAvailableSnapshotCopy();
    std::vector<uint8_t> GetDefeated();
    WorldData GetWorldSnapshotCopy();
    PlayersData GetPlayersCopy();


    void AddArmiesPerTick(AllowInTickThread allowInTickThread);
    
    // process attack/send action
    ActionData SimulateAction(
        AllowInTickThread allowInTickThread,
        PlayerAction& act
    );

    // get defense army for one cell
    int GetCellDefense(
        AllowInTickThread allowInTickThread,
        int player
    );

    // your existing damage logic
    int CalculateRequiredAmount(
        AllowInTickThread allowInTickThread,
        const std::vector<int>& boundary,
        int to
    );

    LabelPosData CalculateLabelPos(AllowInLabelThread allowInLabelThread)
    {
        return _calculate_label_pos();
    }

    void ServerTick(AllowInTickThread allowInTickThread);

#endif // SERVER_PACKAGE


    /*
     * Thread Interface
     */
    void PreparePlayers(AllowInTickThread allowInTickThread);
    
    void ClientTick(AllowInTickThread allowInTickThread);


    // process attack/send action
    void SimulateBoundary(
        AllowInTickThread allowInTickThread,
        const ActionData& action_queue
    );

    void CaptureBoundary(
        AllowInTickThread allowInTickThread,
        int attacker,
        int defender,
        const std::vector<int>& capturedCells
    );

    int GetTickId(AllowInTickThread allowInTickThread);
    int SetTickId(AllowInTickThread allowInTickThread, int tick_id);
    const PlayersData& GetPlayers(AllowInTickThread allowInTickThread);
    ActionData TakeBoundaryActionQueue(AllowInTickThread allowInTickThread);

private:
    // =======================
    // Const values fixed in constructor
    // =======================
    int _width = 0;
    int _height = 0;

    // =======================
    // Writing thread for sharedState
    // =======================
    std::unique_ptr<TickThread> _tick_thread;
    int _tick_id;
    // =======================
    // Reading threads for sharedState
    // =======================

#ifdef SERVER_PACKAGE
    std::unique_ptr<LabelThread> _label_thread;
    PlayerNameRebuilder _rebuilder;
#endif // SERVER_PACKAGE

    std::unique_ptr<HashThread>  _hash_thread;

    // =======================
    // Internal data
    // =======================
    std::vector<Player>                  _players;
    ActionData            _boundary_action_queue;  // queued actions
    std::unordered_map<int, std::string> _tick_hash_map;
    std::queue<uint8_t>                  _defeated_players;
    int                                  _max_player_count;
    bool _initialized;
    // =======================
    // Thread control
    // =======================

    void _start_tick_thread();
    void _stop_tick_thread();

    // =======================
    // Internal logic & Tick Thread functions which needs sharedState update
    // =======================
    void _set_owner(int x, int y, int player);
    int _get_owner(int x, int y) const;

    ActionData _get_tick_attacks()
    {
        return _boundary_action_queue;
    }


    std::string _get_state_hash() const;

    const std::vector<int> _get_territories_with_loop();

    std::vector<int> _get_neighbour_indices(int idx);


#ifdef SERVER_PACKAGE

    void _start_label_thread();
    void _stop_label_thread();
    int _get_armie_delta_per_tick(int landSize);
    void _defeat_player(int player);
    LabelPosData _calculate_label_pos();

#endif // SERVER_PACKAGE

};
