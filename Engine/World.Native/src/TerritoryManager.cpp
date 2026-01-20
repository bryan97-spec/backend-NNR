#include "TerritoryManager.h"
#include "ReadOnlyWrapper.h"



#ifdef SERVER_PACKAGE
// ========================================================
// CONSTRUCTORS
// ========================================================

TerritoryManager::TerritoryManager(int player_count, int max_territories)
    : _player_count(player_count), _max_territories(max_territories)
{
    _player_territories.resize(player_count, 0);
}

int TerritoryManager::_get_player_territory(int player_id) const
{
    return _player_territories[player_id];
}

void TerritoryManager::set_player_territory(int player_id, int pixel_count)
{
    _player_territories[player_id] = pixel_count;
}

void TerritoryManager::update_player_territory(int player_id, int add_pixels_count)
{
    _player_territories[player_id] = _player_territories[player_id] + add_pixels_count;
}

std::vector<int> TerritoryManager::GetTerritories(AllowInTickThread allowInTickThread) {
    return _player_territories;
}

int TerritoryManager::GetPlayerTerritory(AllowInTickThread allowInTickThread, int player_id) {
    return _player_territories[player_id];
}

bool TerritoryManager::check_territory_sum() const
{
    int sum = 0;

    for (int pixels : _player_territories)
    {
        sum += pixels;
    }

    return sum == _max_territories;
}

#endif // SERVER_PACKAGE




