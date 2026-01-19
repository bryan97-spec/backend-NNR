#pragma once

// =======================
// Standard Library
// =======================
#include <vector>
#include <limits>
#include <Datatypes/ReadOnlyWrapper.h>
#include <Datatypes/type.h>

using namespace datatypes;
// =======================
// Project Headers
// =======================


// ============================================================================
// ArmyManager
// ----------------------------------------------------------------------------
// Manages available and outside armies per player and applies growth / defense
// rules during the tick simulation.
// ============================================================================
#ifdef SERVER_PACKAGE
class ArmyManager
{
public:
    // =======================
    // Construction
    // =======================
    ArmyManager(
        int player_count,
        int base_armies,
        int defense_base,
        int defense_rate,
        int army_grow,
        int pixel_limit
    );

    // =======================
    // Configuration Getters
    // =======================
    inline const int GetArmyPixelLimit() const { return _army_pixel_limit; }
    inline const int GetDefenseRate()    const { return _army_defense_rate; }
    inline const int GetDefenseBase()    const { return _army_defense_base; }
    inline const int GetArmyGrowRate()   const { return _army_grow_rate; }

    // =======================
    // Available Armies
    // =======================
    void SetPlayerArmiesAvailable(
        AllowInTickThread allowInTickThread,
        int player_id,
        int armies
    )
    {
        return _set_player_armies_available(player_id, armies);
    }

    int GetPlayerArmiesAvailable(
        AllowInTickThread allowInTickThread,
        int player_id
    )
    {
        return _get_player_armies_available(player_id);
    }

    std::vector<int> GetArmiesAvailable(AllowInTickThread allowInTickThread)
    {
        return _player_armies_available;
    }

    std::vector<int> GetArmiesOutside(AllowInTickThread allowInTickThread)
    {
        return _player_armies_outside;
    }


    void UpdatePlayerArmiesAvailable(
        AllowInTickThread allowInTickThread,
        int player_id,
        int delta_armies,
        int min_limit,
        int max_limit = std::numeric_limits<int>::max()
    )
    {
        _update_player_armies_available(
            player_id,
            delta_armies,
            min_limit,
            max_limit
        );
    }

    // =======================
    // Outside Armies
    // =======================
    void UpdatePlayerArmiesOutside(
        AllowInTickThread allowInTickThread,
        int player_id,
        int delta_armies,
        int min_limit,
        int max_limit = std::numeric_limits<int>::max()
    )
    {
        _update_player_armies_outside(
            player_id,
            delta_armies,
            min_limit,
            max_limit
        );
    }

private:
    // =======================
    // Internal State
    // =======================
    std::vector<int> _player_armies_available;   // player available army count
    std::vector<int> _player_armies_outside;     // player outside army count

    int _player_count = 0;
    int _base_armies = 1000;
    int _army_defense_base = 1;
    int _army_defense_rate = 30;
    int _army_grow_rate = 10;
    int _army_pixel_limit = 10;

    // =======================
    // Available Armies (Internal)
    // =======================
    void _set_player_armies_available(int player_id, int armies);
    int  _get_player_armies_available(int Player_id);

    // =======================
    // Outside Armies (Internal)
    // =======================
    void _set_player_armies_outside(int player_id, int armies);
    int  _get_player_armies_outside(int Player_id);

    void _update_player_armies_available(
        int player_id,
        int delta_armies,
        int min_limit,
        int max_limit = std::numeric_limits<int>::max()
    );

    void _update_player_armies_outside(
        int player_id,
        int delta_armies,
        int min_limit,
        int max_limit = std::numeric_limits<int>::max()
    );

    // =======================
    // Aggregates / Helpers
    // =======================
    const std::vector<int> _get_armies() const;

    inline const std::vector<int> _get_armies_available() const
    {
        return _player_armies_available;
    }

    inline const std::vector<int> _get_armies_outside() const
    {
        return _player_armies_outside;
    }

    inline int _get_player_armies(int player_id)
    {
        return _player_armies_available[player_id]
            + _player_armies_outside[player_id];
    }
};
#endif // SERVER_PACKAGE

