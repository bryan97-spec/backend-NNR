#pragma once

#include <cstdint>
#include <vector>
#include "player.h"
#include <random>
#include <unordered_set>



static uint64_t PosKey(int x, int y)
{
    return (uint64_t(uint32_t(x)) << 32) | uint32_t(y);
}



std::vector<Player> GenerateRandomPlayers(
    int playerCount,
    int mapWidth,
    int mapHeight,
    int startId = 1,
    int margin = 2,
    uint32_t seed = std::random_device{}()
)
{
    std::mt19937 rng(seed);

    std::uniform_int_distribution<int> xDist(margin, mapWidth - 1 - margin);
    std::uniform_int_distribution<int> yDist(margin, mapHeight - 1 - margin);

    std::unordered_set<uint64_t> used;
    used.reserve(playerCount * 2);

    std::vector<Player> players;
    players.reserve(playerCount);

    int id = startId;

    while ((int)players.size() < playerCount)
    {
        int x = xDist(rng);
        int y = yDist(rng);

        uint64_t key = PosKey(x, y);
        if (used.insert(key).second)
        {
            players.emplace_back(id++, x, y);
        }
    }

    return players;
}
