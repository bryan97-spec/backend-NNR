#pragma once

#include <vector>
#include <cstdint>
#include <algorithm>

struct NamePlacement
{
    int tileIndex = -1;   // bottom-right corner
    int size = 0;         // square size
    int nameX = 0;        // top-left x
    int nameY = 0;        // top-left y
};

class PlayerNameRebuilder
{
public:
    PlayerNameRebuilder(int width, int height, int playerCount)
        : _width(width),
        _height(height),
        _playerCount(playerCount),
        _nameDepth(width* height, 0),
        _best(playerCount)
    {
    }

    /**
     * Rebuild name placement for all players
     * tileOwners: size = width * height
     */
    void rebuild(const std::vector<uint8_t>& world_vector)
    {
        std::fill(_nameDepth.begin(), _nameDepth.end(), 0);
        for (auto& b : _best)
            b = NamePlacement{};

        for (int y = 0; y < _height; ++y)
        {
            for (int x = 0; x < _width; ++x)
            {
                int idx = y * _width + x;
                uint8_t owner = world_vector[idx];

                // Treat 0 as "no owner" (your '.' cells)
                if (owner == 0 || owner >= _playerCount)
                {
                    _nameDepth[idx] = 0;
                    continue;
                }

                uint16_t value = 1;

                if (x > 0 && y > 0)
                {
                    int idxL = idx - 1;
                    int idxU = idx - _width;
                    int idxD = idx - _width - 1;

                    // Only extend if the neighboring tiles are the SAME owner
                    if (world_vector[idxL] == owner &&
                        world_vector[idxU] == owner &&
                        world_vector[idxD] == owner)
                    {
                        value = static_cast<uint16_t>(
                            std::min({ _nameDepth[idxL], _nameDepth[idxU], _nameDepth[idxD] }) + 1
                            );
                    }
                }

                _nameDepth[idx] = value;

                // Track best square per player
                if (value > _best[owner].size)
                {
                    _best[owner].size = value;
                    _best[owner].tileIndex = idx;          // bottom-right
                    _best[owner].nameX = x - value + 1;    // top-left
                    _best[owner].nameY = y - value + 1;    // top-left
                }
            }
        }
    }


    const NamePlacement& getPlacement(int playerId) const
    {
        return _best[playerId];
    }

    const std::vector<uint16_t>& getNameDepth() const
    {
        return _nameDepth;
    }

private:
    int _width;
    int _height;
    int _playerCount;

    std::vector<uint16_t> _nameDepth;
    std::vector<NamePlacement> _best;
};

