#pragma once

// =======================
// Standard Library
// =======================
#include <algorithm>
#include <atomic>
#include <cstdint>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

// =======================
// Project Headers
// =======================
#include "ReadOnlyWrapper.h"


// ============================================================================
// BoundaryManager
// ----------------------------------------------------------------------------
// Tracks boundary cells between players and provides fast lookup / mutation
// during tick simulation.
// ============================================================================
class BoundaryManager
{
public:
    // =======================
    // Construction
    // =======================
    BoundaryManager(int width, int height);

    // =======================
    // Public API (Tick Thread)
    // =======================
    std::vector<int> GetBoundary(
        AllowInTickThread allowInTickThread,
        int owner,
        int neighbor
    )
    {
        return _getBoundary(owner, neighbor);
    }

    void InsertCell(
        AllowInTickThread allowInTickThread,
        int owner,
        int neighbor,
        int cellIndex
    )
    {
        return _insertCell(owner, neighbor, cellIndex);
    }

    void RemoveCell(
        AllowInTickThread allowInTickThread,
        int owner,
        int neighbor,
        int cellIndex
    )
    {
        return _removeCell(owner, neighbor, cellIndex);
    }

    void UpdateBoundary(
        AllowInTickThread allowInTickThread,
        int owner,
        int neighbor,
        const std::vector<int>& newCells
    )
    {
        return _updateBoundary(owner, neighbor, newCells);
    }

private:
    friend class TickThread;

    // =======================
    // Grid Dimensions
    // =======================
    int width;
    int height;

    // =======================
    // Boundary Storage
    // =======================
    std::unordered_map<uint16_t, std::unordered_set<int>> _boundaries;
    std::unordered_set<uint16_t> _keys;

    // =======================
    // Internal Accessors
    // =======================
    std::unordered_set<uint16_t> _getBoundaryKeys()
    {
        return _keys;
    }

    std::vector<int> _getBoundary(int owner, int neighbor);

    // =======================
    // Cell Mutations
    // =======================
    void _insertCell(int owner, int neighbor, int cellIndex);
    void _removeCell(int owner, int neighbor, int cellIndex);

    // =======================
    // Queries
    // =======================
    std::vector<uint8_t> _getNeighbourPlayers(int player) const;
    std::vector<int> _getBoundariesOf(int player) const;

    // =======================
    // Boundary Replacement
    // =======================
    void _updateBoundary(
        int owner,
        int neighbor,
        const std::vector<int>& newCells
    );

    // =======================
    // Helpers
    // =======================
    bool _hasBoundary(int owner, int neighbor) const;
    void _clear();
    void _removeCellFromAll(int owner, int cellIndex);

    //void copyWriterToReader();
    //std::string to_string() const;

    inline uint16_t _makeKey(int a, int b) const
    {
        return (uint16_t(a) << 8) | uint16_t(b);
    }
};
