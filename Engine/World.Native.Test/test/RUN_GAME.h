// Conquerer.Engine.Harness.cpp : This file contains the 'main' function. Program execution begins and ends there.
//

#define _HAS_STD_BYTE 0
#define WIN32_LEAN_AND_MEAN
#define NOMINMAX
#include <windows.h>

#include <iostream>
#include <cassert>
#include "WorldLogicCore.h"

#include <vector>
#include <random>
#include <unordered_set>
#include <cstdint>
#include "print.h"
#include "generate_players.h"
#include "label_test.h"
#include "LabelThread.h"


using namespace std;



void PrintActionVectors(std::vector<PlayerAction> attacks)
{
    for (const auto& attack : attacks)
    {
        cout << attack.from_player << " -> " << attack.to_player << endl;
    }
}


void PrintWorldWithLabelInRunGame(const WorldLogicCore& world, int width, int height, int tick, LabelPosData labels)
{
    std::cout << "Tick: " << tick << "\n\n";

    for (int y = 0; y < height; y++)
    {
        for (int x = 0; x < width; x++)
        {
            int owner = world.GetOwner(x, y);

            bool inLabel = false;
            if (owner > 0 && owner < labels.size())
            {
                const auto& lp = labels[owner];
                if (lp.size > 0)
                {
                    inLabel = InLabelRect(x, y, lp.tileIndex, lp.size, width);
                }
            }

            if (inLabel)
            {
                std::cout << GetColor(owner) << owner << "@" << RESET;
            }
            else if (owner == 0)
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

bool InBoundary(const std::vector<Pixel>& pixels, Pixel tileIndex)
{
    return std::find(pixels.begin(), pixels.end(), tileIndex) != pixels.end();
}

void PrintWorldWithBoundaryInRunGame(
    const WorldLogicCore& world,
    AxisPos width,
    AxisPos height,
    int tick,
    const PlayerBoundaryMap& boundaries
)
{
    std::cout << "Tick: " << tick << "\n\n";

    for (AxisPos y = 0; y < height; ++y)
    {
        Pixel rowBase = static_cast<Pixel>(y * width);

        for (AxisPos x = 0; x < width; ++x)
        {
            PlayerId owner = world.GetOwner(x, y);
            Pixel tileIndex = rowBase + x;

            bool inBoundary = false;
            if (owner > 0)
            {
                auto it = boundaries.find(owner);
                if (it != boundaries.end())
                {
                    inBoundary = InBoundary(it->second, tileIndex);
                }
            }

            // ===== EXACTLY 2 VISIBLE CHARS PER TILE =====
            if (owner == 0)
            {
                std::cout << ". ";
            }
            else if (inBoundary)
            {
                std::cout << GetColor(owner) << "@ " << RESET;
            }
            else
            {
                char c = static_cast<char>('0' + (owner % 10));
                std::cout << GetColor(owner) << c << ' ' << RESET;
            }
        }

        std::cout << '\n';
    }
}



void PrintWorldInRunGame(const WorldLogicCore& world, int width, int height, int tick)
{
    /*#ifdef _WIN32
        system("cls");
    #else
        system("clear");
    #endif*/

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



void AssertTerritories(int tick, WorldLogicCore& world)
{
    /*const std::vector<int> incremental = world.get_territories();
    const std::vector<int> scanned = world.get_territories_with_loop();

    assert(incremental.size() == scanned.size());

    for (size_t i = 0; i < incremental.size(); ++i)
    {
        if (incremental[i] != scanned[i])
        {
            std::cerr
                << "❌ Territory mismatch at tick " << tick
                << " | player " << i
                << " | incremental = " << incremental[i]
                << " | scanned = " << scanned[i]
                << std::endl;

            assert(false && "Territory count mismatch detected");
        }
    }
    std::cout << "✅ Tick " << tick << " territory check PASSED: ";*/
}


void PrintTerritories(int tick, WorldLogicCore& world)
{
    /*std::cout << "Tick: " << tick << "\n\n";
    std::cout << "Tick: " << "territories" << "\n\n";
    std::vector<int> territories = world.get_territories();
    for (const int territory : territories)
        std::cout << territory << ", ";
    std::cout << endl;*/
}



#ifdef SERVER_PACKAGE

int run_game_server()
{
#ifdef _WIN32
    EnableANSIColors();
#endif
    int Width = 80;
    int Height = 40;
    int playerCount = 5;

    WorldLogicCore world(
        Width,
        Height,
        playerCount,
        /* initial_army_size */ 1000,
        /* army_grow */ 1,
        /* pixel_limit */ 10,
        /* defense_rate */ 50,
        /* defense_base */ 1,
        /* background_player */ 0,
        /* fast speed */ 1
    );

    std::vector<Player> players = {
        {1,  2,  2},
        {2,  4,  5},
        {3,  2, 29},
        {4, 29, 29},
    };

    /*std::vector<Player> players = {
    {  1,  2,  2}, {  2, 12,  2}, {  3, 22,  2}, {  4, 32,  2}, {  5, 42,  2},
    {  6, 52,  2}, {  7, 62,  2}, {  8, 72,  2}, {  9, 82,  2}, { 10, 92,  2},

    { 11,  2, 12}, { 12, 12, 12}, { 13, 22, 12}, { 14, 32, 12}, { 15, 42, 12},
    { 16, 52, 12}, { 17, 62, 12}, { 18, 72, 12}, { 19, 82, 12}, { 20, 92, 12},

    { 21,  2, 22}, { 22, 12, 22}, { 23, 22, 22}, { 24, 32, 22}, { 25, 42, 22},
    { 26, 52, 22}, { 27, 62, 22}, { 28, 72, 22}, { 29, 82, 22}, { 30, 92, 22},

    { 31,  2, 32}, { 32, 12, 32}, { 33, 22, 32}, { 34, 32, 32}, { 35, 42, 32},
    { 36, 52, 32}, { 37, 62, 32}, { 38, 72, 32}, { 39, 82, 32}, { 40, 92, 32},

    { 41,  2, 42}, { 42, 12, 42}, { 43, 22, 42}, { 44, 32, 42}, { 45, 42, 42},
    { 46, 52, 42}, { 47, 62, 42}, { 48, 72, 42}, { 49, 82, 42}, { 50, 92, 42},

    { 51,  2, 52}, { 52, 12, 52}, { 53, 22, 52}, { 54, 32, 52}, { 55, 42, 52},
    { 56, 52, 52}, { 57, 62, 52}, { 58, 72, 52}, { 59, 82, 52}, { 60, 92, 52},

    { 61,  2, 62}, { 62, 12, 62}, { 63, 22, 62}, { 64, 32, 62}, { 65, 42, 62},
    { 66, 52, 62}, { 67, 62, 62}, { 68, 72, 62}, { 69, 82, 62}, { 70, 92, 62},

    { 71,  2, 72}, { 72, 12, 72}, { 73, 22, 72}, { 74, 32, 72}, { 75, 42, 72},
    { 76, 52, 72}, { 77, 62, 72}, { 78, 72, 72}, { 79, 82, 72}, { 80, 92, 72},

    { 81,  2, 82}, { 82, 12, 82}, { 83, 22, 82}, { 84, 32, 82}, { 85, 42, 82},
    { 86, 52, 82}, { 87, 62, 82}, { 88, 72, 82}, { 89, 82, 82}, { 90, 92, 82},

    { 91,  2, 92}, { 92, 12, 92}, { 93, 22, 92}, { 94, 32, 92}, { 95, 42, 92},
    { 96, 52, 92}, { 97, 62, 92}, { 98, 72, 92}, { 99, 82, 92}, {100, 92, 92},
    };*/


    world.InitPlayers(players);
    //PrintWorldInRunGame(world, Width, Height, 0);

    std::vector<PlayerAction> actions = {
        {1, 0, 500, 1},
        {2, 0, 500, 1},
        {3, 0, 500, 1},
        {4, 0, 500, 1},
        {4, 3, 500, 1},
        {3, 2, 500, 1},
    };

    /*std::vector<PlayerAction> actions = {
    {  1, 0, 500, 1}, {  2, 0, 500, 1}, {  3, 0, 500, 1}, {  4, 0, 500, 1}, {  5, 0, 500, 1},
    {  6, 0, 500, 1}, {  7, 0, 500, 1}, {  8, 0, 500, 1}, {  9, 0, 500, 1}, { 10,  9, 500, 1},

    { 11, 0, 500, 1}, { 12, 0, 500, 1}, { 13, 0, 500, 1}, { 14, 0, 500, 1}, { 15, 0, 500, 1},
    { 16, 0, 500, 1}, { 17, 0, 500, 1}, { 18, 0, 500, 1}, { 19, 0, 500, 1}, { 20, 19, 500, 1},

    { 21, 0, 500, 1}, { 22, 0, 500, 1}, { 23, 0, 500, 1}, { 24, 0, 500, 1}, { 25, 0, 500, 1},
    { 26, 0, 500, 1}, { 27, 0, 500, 1}, { 28, 0, 500, 1}, { 29, 0, 500, 1}, { 30, 29, 500, 1},

    { 31, 0, 500, 1}, { 32, 0, 500, 1}, { 33, 0, 500, 1}, { 34, 0, 500, 1}, { 35, 0, 500, 1},
    { 36, 0, 500, 1}, { 37, 0, 500, 1}, { 38, 0, 500, 1}, { 39, 0, 500, 1}, { 40, 39, 500, 1},

    { 41, 0, 500, 1}, { 42, 0, 500, 1}, { 43, 0, 500, 1}, { 44, 0, 500, 1}, { 45, 0, 500, 1},
    { 46, 0, 500, 1}, { 47, 0, 500, 1}, { 48, 0, 500, 1}, { 49, 0, 500, 1}, { 50, 49, 500, 1},

    { 51, 0, 500, 1}, { 52, 0, 500, 1}, { 53, 0, 500, 1}, { 54, 0, 500, 1}, { 55, 0, 500, 1},
    { 56, 0, 500, 1}, { 57, 0, 500, 1}, { 58, 0, 500, 1}, { 59, 0, 500, 1}, { 60, 59, 500, 1},

    { 61, 0, 500, 1}, { 62, 0, 500, 1}, { 63, 0, 500, 1}, { 64, 0, 500, 1}, { 65, 0, 500, 1},
    { 66, 0, 500, 1}, { 67, 0, 500, 1}, { 68, 0, 500, 1}, { 69, 0, 500, 1}, { 70, 69, 500, 1},

    { 71, 0, 500, 1}, { 72, 0, 500, 1}, { 73, 0, 500, 1}, { 74, 0, 500, 1}, { 75, 0, 500, 1},
    { 76, 0, 500, 1}, { 77, 0, 500, 1}, { 78, 0, 500, 1}, { 79, 0, 500, 1}, { 80, 79, 500, 1},

    { 81, 0, 500, 1}, { 82, 0, 500, 1}, { 83, 0, 500, 1}, { 84, 0, 500, 1}, { 85, 0, 500, 1},
    { 86, 0, 500, 1}, { 87, 0, 500, 1}, { 88, 0, 500, 1}, { 89, 0, 500, 1}, { 90, 89, 500, 1},

    { 91, 0, 500, 1}, { 92, 0, 500, 1}, { 93, 0, 500, 1}, { 94, 0, 500, 1}, { 95, 0, 500, 1},
    { 96, 0, 500, 1}, { 97, 0, 500, 1}, { 98, 0, 500, 1}, { 99, 0, 500, 1}, {100, 99, 500, 1},
    };*/


    world.StartWorld();

    //PrintWorldInRunGame(world, Width, Height, 1);

    for (int i = 0; i < 200; i++)
    {
        std::vector<LabelPos> ro;
        ro.resize(players.size());

        ro = world.GetLabelPosSnapshotCopy();

        world.AddActions(actions);
        world.AddActions(actions);
        //std::vector<ActionVector> real_actions = world.getTickAttacks();
        PrintWorldWithLabelInRunGame(world, Width, Height, i, ro);
        /*PrintTerritories(i, world);*/
        AssertTerritories(i, world);
        std::this_thread::sleep_for(std::chrono::milliseconds(2000));

#ifdef SERVER_PACKAGE
        //auto result = world.shared_state.ConsumeBoundaryActions();
        auto boundaryPlayerActions = world.ConsumeBoundaryPlayerActions();

        for (const auto& action : boundaryPlayerActions)
        {
            printf(
                "[Boundary] tick=%d actions=%zu\n",
                action.tick,
                action.from_player,
                action.to_player
            );
        }

        std::vector<uint8_t> defeated = world.GetDefeated();

        if (!defeated.empty())
        {
            std::cout << "Defeated players: ";

            for (uint8_t player : defeated)
            {
                std::cout << static_cast<int>(player) << " ";
            }

            std::cout << std::endl;
        }
#endif // SERVER_PACKAGE



    }

    return 1;

}


#else

int run_game_client()
{
#ifdef _WIN32
    EnableANSIColors();
#endif
    AxisPos Width = 80;
    AxisPos Height = 40;
    int playerCount = 5;

    WorldLogicCore world;

    world.Initialize(
        Width,
        Height,
        playerCount,
        /* initial_army_size */ 1000,
        /* army_grow */ 1,
        /* pixel_limit */ 10,
        /* defense_rate */ 50,
        /* defense_base */ 1,
        /* background_player */ 0,
        /* fast speed */ 1
    );


    std::vector<Player> players = {
        {1,  2,  2},
        {2,  4,  5},
        {3,  2, 29},
        {4, 29, 29},
    };


    world.InitPlayers(players);
    //PrintWorldInRunGame(world, Width, Height, 0);

    std::vector<PlayerAction> actions = {
        {1, 0, 500, 1},
        {2, 0, 500, 1},
        {3, 0, 500, 1},
        {4, 0, 500, 1},
        {4, 3, 500, 1},
        {3, 2, 500, 1},
    };

    std::vector<PlayerAction> boundaryActions = {
        {1, 0, 0, 1},
        {2, 0, 0, 1},
        {3, 0, 0, 1},
        {4, 0, 0, 1},
    };

    /*std::vector<PlayerAction> actions = {
    {  1, 0, 500, 1}, {  2, 0, 500, 1}, {  3, 0, 500, 1}, {  4, 0, 500, 1}, {  5, 0, 500, 1},
    {  6, 0, 500, 1}, {  7, 0, 500, 1}, {  8, 0, 500, 1}, {  9, 0, 500, 1}, { 10,  9, 500, 1},

    { 11, 0, 500, 1}, { 12, 0, 500, 1}, { 13, 0, 500, 1}, { 14, 0, 500, 1}, { 15, 0, 500, 1},
    { 16, 0, 500, 1}, { 17, 0, 500, 1}, { 18, 0, 500, 1}, { 19, 0, 500, 1}, { 20, 19, 500, 1},

    { 21, 0, 500, 1}, { 22, 0, 500, 1}, { 23, 0, 500, 1}, { 24, 0, 500, 1}, { 25, 0, 500, 1},
    { 26, 0, 500, 1}, { 27, 0, 500, 1}, { 28, 0, 500, 1}, { 29, 0, 500, 1}, { 30, 29, 500, 1},

    { 31, 0, 500, 1}, { 32, 0, 500, 1}, { 33, 0, 500, 1}, { 34, 0, 500, 1}, { 35, 0, 500, 1},
    { 36, 0, 500, 1}, { 37, 0, 500, 1}, { 38, 0, 500, 1}, { 39, 0, 500, 1}, { 40, 39, 500, 1},

    { 41, 0, 500, 1}, { 42, 0, 500, 1}, { 43, 0, 500, 1}, { 44, 0, 500, 1}, { 45, 0, 500, 1},
    { 46, 0, 500, 1}, { 47, 0, 500, 1}, { 48, 0, 500, 1}, { 49, 0, 500, 1}, { 50, 49, 500, 1},

    { 51, 0, 500, 1}, { 52, 0, 500, 1}, { 53, 0, 500, 1}, { 54, 0, 500, 1}, { 55, 0, 500, 1},
    { 56, 0, 500, 1}, { 57, 0, 500, 1}, { 58, 0, 500, 1}, { 59, 0, 500, 1}, { 60, 59, 500, 1},

    { 61, 0, 500, 1}, { 62, 0, 500, 1}, { 63, 0, 500, 1}, { 64, 0, 500, 1}, { 65, 0, 500, 1},
    { 66, 0, 500, 1}, { 67, 0, 500, 1}, { 68, 0, 500, 1}, { 69, 0, 500, 1}, { 70, 69, 500, 1},

    { 71, 0, 500, 1}, { 72, 0, 500, 1}, { 73, 0, 500, 1}, { 74, 0, 500, 1}, { 75, 0, 500, 1},
    { 76, 0, 500, 1}, { 77, 0, 500, 1}, { 78, 0, 500, 1}, { 79, 0, 500, 1}, { 80, 79, 500, 1},

    { 81, 0, 500, 1}, { 82, 0, 500, 1}, { 83, 0, 500, 1}, { 84, 0, 500, 1}, { 85, 0, 500, 1},
    { 86, 0, 500, 1}, { 87, 0, 500, 1}, { 88, 0, 500, 1}, { 89, 0, 500, 1}, { 90, 89, 500, 1},

    { 91, 0, 500, 1}, { 92, 0, 500, 1}, { 93, 0, 500, 1}, { 94, 0, 500, 1}, { 95, 0, 500, 1},
    { 96, 0, 500, 1}, { 97, 0, 500, 1}, { 98, 0, 500, 1}, { 99, 0, 500, 1}, {100, 99, 500, 1},
    };*/


    world.StartWorld();

    //PrintWorldInRunGame(world, Width, Height, 1);

    for (int i = 0; i < 200; i++)
    {
        if (world.GetGameState() != GameState::Running) {
            continue;
        }
        

#ifdef SERVER_PACKAGE
        std::vector<LabelPos> ro;
        ro.resize(players.size());
        ro = world.GetLabelPosSnapshotCopy();
        world.AddActions(actions);
        world.AddActions(actions);

        PrintWorldWithLabelInRunGame(world, Width, Height, i, ro);

#endif // SERVER_PACKAGE

#ifndef SERVER_PACKAGE
        world.AddBoundaryActions(boundaryActions);
        
        auto boundaries = world.GetAllBoundaries();

        if (boundaries.empty())
        {
            std::cout << "[Boundary] no boundaries\n";
        }
        PrintWorldWithBoundaryInRunGame(world, Width, Height, i, boundaries);

#endif // !SERVER_PACKAGE
        
        //std::vector<ActionVector> real_actions = world.getTickAttacks();
        /*PrintTerritories(i, world);*/
        AssertTerritories(i, world);
        std::this_thread::sleep_for(std::chrono::milliseconds(1000));

#ifdef SERVER_PACKAGE
        //auto result = world.shared_state.ConsumeBoundaryActions();
        auto result = world.GetBoundaryActions();

        for (const auto& batch : result)
        {
            printf(
                "[Boundary] tick=%d actions=%zu\n",
                batch.tick_id,
                batch.boundary_actions.size()
            );
        }
#endif // SERVER_PACKAGE
    }

    return 1;

}


#endif // SERVER_PACKAGE

