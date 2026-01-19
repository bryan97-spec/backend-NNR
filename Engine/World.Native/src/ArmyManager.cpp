#include "ArmyManager.h"

// ========================================================
// CONSTRUCTORS
// ========================================================
#ifdef SERVER_PACKAGE


ArmyManager::ArmyManager(int player_count, int base_armies, int defense_base, int defense_rate, int army_grow, int pixel_limit)
    : _player_count(player_count),
    _base_armies(base_armies),
    _army_defense_base(defense_base),
    _army_defense_rate(defense_rate),
    _army_grow_rate(army_grow),
    _army_pixel_limit(pixel_limit)
{
    _player_armies_available.resize(player_count, base_armies);
    _player_armies_outside.resize(player_count, 0);

}

int ArmyManager::_get_player_armies_available(int player_id)
{
    return _player_armies_available[player_id];
}


void ArmyManager::_set_player_armies_available(int player_id, int armies)
{
    _player_armies_available[player_id] = armies;
}


void ArmyManager::_set_player_armies_outside(int player_id, int armies)
{
    _player_armies_outside[player_id] = armies;
}


int ArmyManager::_get_player_armies_outside(int player_id)
{
    return _player_armies_outside[player_id];

}


void  ArmyManager::_update_player_armies_available(int player_id, int delta_armies, int min_limit, int max_limit)
{
   _player_armies_available[player_id] = std::min(max_limit, std::max(min_limit, _player_armies_available[player_id] + delta_armies));
}


void ArmyManager::_update_player_armies_outside(int player_id, int delta_armies, int min_limit, int max_limit)
{
    _player_armies_outside[player_id] = std::min(max_limit, std::max(min_limit, _player_armies_outside[player_id] + delta_armies));
}

const std::vector<int> ArmyManager::_get_armies() const
{
    std::vector<int> result;
    result.reserve(_player_count);

    for (int i = 0; i < _player_count; ++i)
    {
        result.push_back(
            _player_armies_available[i] + _player_armies_outside[i]
        );
    }

    return result;
}

#endif // SERVER_PACKAGE
