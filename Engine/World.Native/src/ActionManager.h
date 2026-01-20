#ifndef ACTION_MANAGER_H
#define ACTION_MANAGER_H

// =======================
// Standard Library
// =======================
#include <queue>
#include <unordered_map>
#include <vector>

// =======================
// Project Headers
// =======================
#include "ReadOnlyWrapper.h"

// =======================
// Data Structures
// =======================
struct Position
{
    int x = 0;
    int y = 0;
};

struct PlayerAction
{
    int from_player;      // who
    int to_player = 0;    // whom
    int amount = 0;       // amount
    int action_type;      // 0: init, 1: attack, 2: send, ...
    int tick = 0;

    Position From;
    Position To;
};

struct TickBoundaryActions
{
    int tick_id;
    std::vector<PlayerAction> boundary_actions;
};

// ============================================================================
// ActionManager
// ----------------------------------------------------------------------------
// Collects, aggregates, and preprocesses player actions per tick.
// ============================================================================
class ActionManager
{
public:
    // =======================
    // Public API
    // =======================
    void Clear();

    void AddAction(const PlayerAction act);
    void AddActionCount(int count);
#ifdef SERVER_PACKAGE
    int Preprocess(AllowInTickThread allowInTickThread)
    {
        return _preprocess();
    }

    void UpdateActionAmount(
        AllowInTickThread allowInTickThread,
        int action_type,
        int from,
        int to,
        int new_amount
    )
    {
        return _update_action_amount(action_type, from, to, new_amount);
    }
#endif // SERVER_PACKAGE

    

    

    std::unordered_map<uint16_t, int>
        GetAttackMap(AllowInTickThread allowInTickThread)
    {
        return _attack_map;
    }

    std::unordered_map<uint16_t, int>
        GetSendMap(AllowInTickThread allowInTickThread)
    {
        return _send_map;
    }

private:
    // =======================
    // Internal Storage
    // =======================
    std::vector<PlayerAction> _actions;

    std::unordered_map<uint16_t, int> _attack_map;
    std::unordered_map<uint16_t, int> _send_map;

    // Aggregated action counts per tick
    std::queue<int> _action_count_queue;

    // =======================
    // Internal Accessors
    // =======================
    std::vector<PlayerAction>& _get_actions();
    const std::vector<PlayerAction>& _get_actions() const;

    // =======================
    // Internal Logic
    // =======================
#ifdef SERVER_PACKAGE
    int  _preprocess();
    void _update_action_amount(int action_type, int from, int to, int new_amount);
#endif // SERVER_PACKAGE


    // =======================
    // Helpers
    // =======================
    inline static uint16_t _make_key(int from, int to)
    {
        return (static_cast<uint16_t>(from) << 8)
            | static_cast<uint16_t>(to);
    }
};

#endif // ACTION_MANAGER_H
