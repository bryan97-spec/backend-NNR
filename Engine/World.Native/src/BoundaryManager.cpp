#include "BoundaryManager.h"
#include <unordered_set>

// ========================================================
// CONSTRUCTOR
// ========================================================

BoundaryManager::BoundaryManager(int w, int h)
    : width(w), height(h)
{
}

// ========================================================
// GETTERS
// ========================================================

//BoundaryData* BoundaryManager::getWriteBuffer()
//{
//    BoundaryData* current = activeBuffer.load(std::memory_order_acquire);
//    return (current == &buffer1) ? &buffer2 : &buffer1;
//}

std::vector<int> BoundaryManager::_getBoundary(int owner, int neighbor)
{
    uint16_t key = _makeKey(owner, neighbor);
    //BoundaryData* write = getWriteBuffer();
    auto it = _boundaries.find(key);
    if (it == _boundaries.end())
        return {};

    // Convert set → vector (same behavior as before)
    return std::vector<int>(it->second.begin(), it->second.end());
}

bool BoundaryManager::_hasBoundary(int owner, int neighbor) const
{
    // uint16_t key = makeKey(owner, neighbor);
    // auto it = boundaries.find(key);
    // return it != boundaries.end() && !it->second.empty();
    return false;
}

std::vector<int> BoundaryManager::_getBoundariesOf(int player) const
{
    // std::unordered_set<int> unique;
    // unique.reserve(256);

    // for (const auto& kv : boundaries)
    // {
    //     int owner = kv.first >> 8;
    //     if (owner != player)
    //         continue;

    //     for (int idx : kv.second)
    //         unique.insert(idx);
    // }

    // return std::vector<int>(unique.begin(), unique.end());
    return {};
}

std::vector<uint8_t>
BoundaryManager::_getNeighbourPlayers(int player) const
{
    std::unordered_set<uint8_t> unique;

    /*const BoundaryData* data =
        activeBuffer.load(std::memory_order_acquire);*/

    for (uint16_t key : _keys)
    {
        int owner = key >> 8;
        uint8_t neigh = static_cast<uint8_t>(key & 0xFF);

        if (owner == player && neigh != player)
            unique.insert(neigh);
    }

    return { unique.begin(), unique.end() };
}

// ========================================================
// UPDATE WHOLE LIST
// ========================================================

void BoundaryManager::_updateBoundary(
    int owner,
    int neighbor,
    const std::vector<int>& newCells)
{
    uint16_t key = _makeKey(owner, neighbor);

    // BoundaryData& data = *writerBuffer;
    //BoundaryData* write = getWriteBuffer();


    if (newCells.empty())
    {
        _keys.erase(key);
        //write->keys.erase(key);
        _boundaries.erase(key);
        return;
    }

    _boundaries[key].clear();
    //s.reserve(newCells.size());

    for (int idx : newCells)
        _boundaries[key].insert(idx);

    _keys.insert(key);
}


// ========================================================
// MODIFY SINGLE CELL
// ========================================================

void BoundaryManager::_insertCell(int owner, int neighbor, int cellIndex)
{
    if (owner == neighbor)
        return;

    uint16_t key = _makeKey(owner, neighbor);

    //BoundaryData* write = getWriteBuffer();
    _boundaries[key].insert(cellIndex);
    _keys.insert(key);
}


void BoundaryManager::_removeCell(int owner, int neighbor, int cellIndex)
{
    if (owner == neighbor)
        return;

    uint16_t key = _makeKey(owner, neighbor);

    //BoundaryData* write = getWriteBuffer();

    auto it = _boundaries.find(key);
    if (it == _boundaries.end())
        return;

    it->second.erase(cellIndex);

    if (it->second.empty())
    {
        _boundaries.erase(it);
        _keys.erase(key);
    }
}

//void BoundaryManager::copyWriterToReader()
//{
//    BoundaryData* writerBuffer = getWriteBuffer();
//    activeBuffer.store(writerBuffer, std::memory_order_release);
//}

// ========================================================
// UTILITY
// ========================================================

void BoundaryManager::_clear()
{
    _keys.clear();
    _boundaries.clear();

    //buffer2.keys.clear();
    // keys.clear();
}

void BoundaryManager::_removeCellFromAll(int owner, int cellIndex)
{
    // for (auto it = boundaries.begin(); it != boundaries.end(); )
    // {
    //     int o = it->first >> 8;
    //     if (o != owner) {
    //         ++it;
    //         continue;
    //     }

    //     it->second.erase(cellIndex);

    //     if (it->second.empty())
    //         it = boundaries.erase(it);
    //     else
    //         ++it;
    // }
}

//std::string BoundaryManager::to_string() const
//{
//    //std::ostringstream oss;
//
//    //// 1️⃣ Collect and sort all (owner, neighbor) keys
//    //std::vector<uint16_t> keys;
//    //keys.reserve(boundaries.size());
//
//    //for (const auto& kv : boundaries)
//    //    keys.push_back(kv.first);
//
//    //std::sort(keys.begin(), keys.end());
//
//    //// 2️⃣ Serialize each boundary deterministically
//    //for (uint16_t key : keys)
//    //{
//    //    int owner = key >> 8;
//    //    int neighbor = key & 0xFF;
//
//    //    oss << "B[" << owner << "->" << neighbor << "]:";
//
//    //    const auto& cellSet = boundaries.at(key);
//
//    //    // Sort cell indices
//    //    std::vector<int> cells(cellSet.begin(), cellSet.end());
//    //    std::sort(cells.begin(), cells.end());
//
//    //    for (int idx : cells)
//    //    {
//    //        oss << idx << ",";
//    //    }
//
//    //    oss << "|"; // boundary separator
//    //}
//
//    //return oss.str();
//
//    return "";
//}
