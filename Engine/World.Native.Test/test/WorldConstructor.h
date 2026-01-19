
#pragma once


#define _HAS_STD_BYTE 0
#define WIN32_LEAN_AND_MEAN
#define NOMINMAX
#include <windows.h>

#include <iostream>
#include "WorldLogicCore.h"

#include <vector>
#include <random>
#include <unordered_set>
#include <cstdint>
#include "print.h"
#include "generate_players.h"


using namespace std;

void PrintWorldInWorldConstructor(const WorldLogicCore& world, int width, int height, int tick)
{
#ifdef _WIN32
    system("cls");
#else
    system("clear");
#endif

    std::cout << "Tick: " << tick << "\n\n";

    for (int y = 0; y < height; y++)
    {
        for (int x = 0; x < width; x++)
        {
            int owner = world.GetOwner(x, y);

            if (owner == 0)
            {
                std::cout << ". ";
            }
            else
            {
                std::cout << GetColor(owner) << owner << RESET << ' ';
            }
        }
        std::cout << '\n';
    }
}


#ifdef SERVER_PACKAGE
int run_world_constructor()
{

#ifdef _WIN32
    EnableANSIColors();
#endif


    for (int i = 0; i < 200; i++)
    {
        int Width = 80;
        int Height = 40;
        int playerCount = 9;

        WorldLogicCore world(
            Width,
            Height,
            playerCount,
            /* initial_army_size */ 10,
            /* army_grow */ 1,
            /* pixel_limit */ 10,
            /* defense_rate */ 50,
            /* defense_base */ 1,
            /* background_player */ 0,
            2
        );

        std::vector<Player> players =
            GenerateRandomPlayers(playerCount - 1, Width, Height);

        world.InitPlayers(players);


        PrintWorldInWorldConstructor(world, Width, Height, i);
        std::this_thread::sleep_for(std::chrono::milliseconds(2000));
    }
    return 1;
}
#endif // SERVER_PACKAGE


