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


using namespace std;




#ifdef _WIN32
#include <windows.h>
void EnableANSIColors()
{
    HANDLE hOut = GetStdHandle(STD_OUTPUT_HANDLE);
    if (hOut == INVALID_HANDLE_VALUE) return;

    DWORD dwMode = 0;
    if (!GetConsoleMode(hOut, &dwMode)) return;

    dwMode |= ENABLE_VIRTUAL_TERMINAL_PROCESSING;
    SetConsoleMode(hOut, dwMode);
}
#endif


const char* GetColor(int owner)
{
    switch (owner)
    {
        // normal colors
    case 1:  return "\033[31m"; // red
    case 2:  return "\033[32m"; // green
    case 3:  return "\033[33m"; // yellow
    case 4:  return "\033[34m"; // blue
    case 5:  return "\033[35m"; // magenta
    case 6:  return "\033[36m"; // cyan
    case 7:  return "\033[37m"; // white (light gray)

        // bright colors
    case 8:  return "\033[91m"; // bright red
    case 9:  return "\033[92m"; // bright green
    case 10: return "\033[93m"; // bright yellow
    case 11: return "\033[94m"; // bright blue
    case 12: return "\033[95m"; // bright magenta
    case 13: return "\033[96m"; // bright cyan
    case 14: return "\033[97m"; // bright white

        // a few “nice extras” (less commonly used but useful)
    case 15: return "\033[90m"; // bright black / dark gray

    default: return "\033[0m";  // reset
    }
}


constexpr const char* RESET = "\033[0m";



