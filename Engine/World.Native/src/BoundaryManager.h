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
#include <Datatypes/ReadOnlyWrapper.h>
#include <Datatypes/type.h>

using namespace datatypes;
// =======================
// Project Headers
// =======================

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
        return _getBoundary(owner, neighbor, _boundaries);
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

    const BoundaryData& GetBoundaries(AllowInTickThread allowInTickThread) {
        return _boundaries;
    }


    // =======================
    // Public Helpers
    // =======================
    std::vector<int> static GetBoundary(int owner, int neighbor, const BoundaryData& boundaries) {
        return _getBoundary(owner, neighbor, boundaries);
    }

    /// <summary>
    /// auto [a, b] = _splitKey(key);
    /// std::cout << "a=" << PlayerId(a) << ", b=" << PlayerId(b) << std::endl;
    /// </summary>
    /// <param name="key"> boundary key </param>
    /// <returns></returns>
    inline static std::pair<PlayerId, PlayerId> _splitKey(uint16_t key)
    {
        return {
            static_cast<PlayerId>(key >> 8),  // owner
            static_cast<PlayerId>(key & 0xFF)    // neighbor
        };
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
    BoundaryData _boundaries;
    std::unordered_set<uint16_t> _keys;

    // =======================
    // Internal Accessors
    // =======================
    std::unordered_set<uint16_t> _getBoundaryKeys()
    {
        return _keys;
    }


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

    void _clear();

    // =======================
    // Private Helpers
    // =======================
    bool _hasBoundary(int owner, int neighbor) const;
    void _removeCellFromAll(int owner, int cellIndex);
    inline static BoundaryKey _makeKey(PlayerId owner, PlayerId neighbor)
    {
        return (BoundaryKey(owner) << 8) | BoundaryKey(neighbor);
    }

    

    std::vector<int> static _getBoundary(int owner, int neighbor, const BoundaryData& boundaries);

};
