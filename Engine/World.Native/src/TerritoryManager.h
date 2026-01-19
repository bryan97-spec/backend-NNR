#pragma once
#include <vector>

#include <Datatypes/ReadOnlyWrapper.h>
#include <Datatypes/type.h>

using namespace datatypes;

#ifdef SERVER_PACKAGE
class TerritoryManager
{
public:
    TerritoryManager(int player_count, int max_territories);

    void set_player_territory(int player_id, int pixelCount);

    void update_player_territory(int player_id, int add_pixels_count);

    // testing: at the end of tick
    bool check_territory_sum() const;

    void clear_territories() { std::fill(_player_territories.begin(), _player_territories.end(), 0); }

    std::vector<int> GetTerritories(AllowInTickThread allowInTickThread);
    int GetPlayerTerritory(AllowInTickThread allowInTickThread, PlayerId player_id);



private:
    std::vector<int> _player_territories;              // player territory pixel count
    int _player_count = 0;
    int _max_territories;

    int _get_player_territory(int player_id) const;
};
#endif // SERVER_PACKAGE


