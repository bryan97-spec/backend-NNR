// WorldLogicCore.cpp (UPDATED to match the SharedState snapshot/move + tick-id design)

#include "WorldLogicCore.h"

#include "SharedState.h"
#include "ActionManager.h"

#include <algorithm>
#include <array>
#include <chrono>
#include <cstdint>
#include <cstring>
#include <functional>
#include <iostream>
#include <iterator>
#include <limits>
#include <numeric>
#include <string>
#include <thread>
#include <unordered_set>
#include <unordered_map>

// ================================================================
// Ctors / Dtor
// ================================================================

#ifdef SERVER_PACKAGE
WorldLogicCore::WorldLogicCore(
    int w,
    int h,
    int max_player_count,
    int initial_army_size,
    int army_grow,
    int pixel_limit,
    int defense_rate,
    int defense_base,
    int background_player,
    int attack_repeat
)
    : boundary_manager(w, h)
    , territories(max_player_count, w* h)
    , armies(max_player_count, initial_army_size, defense_base, defense_rate, army_grow, pixel_limit)
    , _width(w)
    , _height(h)
    , _max_player_count(max_player_count)
    , _tick_thread(std::make_unique<TickThread>(*this, TICK_MILLISECONDS))
    , _label_thread(std::make_unique<LabelThread>(*this, TICK_MILLISECONDS* LABEL_THREAD_HOP_COUNT))
    , _rebuilder(PlayerNameRebuilder(w, h, max_player_count))
{
    world_data_vector.resize(static_cast<size_t>(w) * static_cast<size_t>(h), static_cast<uint8_t>(BACKGROUND_PLAYER));
    action_manager.Clear();
    shared_state.SetGameState(GameState::Starting);
    _initialized = true;
}
#else
WorldLogicCore::WorldLogicCore()
    : boundary_manager(0, 0)
{
}
#endif // SERVER_PACKAGE

WorldLogicCore::~WorldLogicCore()
{
    StopWorld(); // MUST stop before destruction
}

#ifndef SERVER_PACKAGE
void WorldLogicCore::Initialize(
    int w,
    int h,
    int max_player_count,
    int initial_army_size,
    int army_grow,
    int pixel_limit,
    int defense_rate,
    int defense_base,
    int background_player,
    int attack_repeat
)
{
    (void)initial_army_size;
    (void)army_grow;
    (void)pixel_limit;
    (void)defense_rate;
    (void)defense_base;
    (void)attack_repeat;

    if (_initialized)
        return;

    _width = w;
    _height = h;
    _max_player_count = max_player_count;

    boundary_manager = BoundaryManager(w, h);

    world_data_vector.clear();
    world_data_vector.resize(static_cast<size_t>(w) * static_cast<size_t>(h), static_cast<uint8_t>(background_player));

    action_manager.Clear();
    shared_state.SetGameState(GameState::Starting);

    _tick_thread = std::make_unique<TickThread>(*this, TICK_MILLISECONDS);

    _initialized = true;
}
#endif // !SERVER_PACKAGE

// ================================================================
// World start/stop
// ================================================================

GameState WorldLogicCore::StartWorld()
{
    _start_tick_thread();

#ifdef SERVER_PACKAGE
    _start_label_thread();
#endif

    while (true)
    {
        const GameState state = shared_state.ReadGameState();
        if (state == GameState::Running)
            return state;

        std::this_thread::sleep_for(std::chrono::milliseconds(10));
    }
}

void WorldLogicCore::StopWorld()
{
    _stop_tick_thread();
#ifdef SERVER_PACKAGE
    _stop_label_thread();
#endif
}

#ifndef SERVER_PACKAGE
void WorldLogicCore::AddBoundaryActions(std::vector<PlayerAction> actions)
{
    shared_state.PublishBoundaryActions(std::move(actions));
}
#endif // !SERVER_PACKAGE

// ================================================================
// Player setup
// ================================================================

void WorldLogicCore::InitPlayers(const std::vector<Player>& players)
{
    shared_state.SetGameState(GameState::Lobby);
    _players = players;
}

void WorldLogicCore::PreparePlayers(AllowInTickThread allowInTickThread)
{
    std::fill(world_data_vector.begin(), world_data_vector.end(), 0);

#ifdef SERVER_PACKAGE
    territories.set_player_territory(0, _width * _height);
#endif

    for (const Player& p : _players)
    {
        const int x = p.x();
        const int y = p.y();
        if (x == 0 && y == 0) continue;

        const int player_no = p.id();

#ifdef SERVER_PACKAGE
        territories.set_player_territory(player_no, 0);
#endif

        const int idx = y * _width + x;
        if (_get_owner(x, y) == BACKGROUND_PLAYER)
        {
            _set_owner(x, y, player_no);

#ifdef SERVER_PACKAGE
            territories.update_player_territory(player_no, 1);
            territories.update_player_territory(BACKGROUND_PLAYER, -1);
#endif

            boundary_manager.InsertCell(allowInTickThread, player_no, BACKGROUND_PLAYER, idx);

            for (int neigh_idx : _get_neighbour_indices(idx))
            {
                boundary_manager.InsertCell(allowInTickThread, BACKGROUND_PLAYER, player_no, neigh_idx);
            }
        }
    }

    for (int i = 0; i < 5; i++)
    {
        for (const Player& p : _players)
        {
            const int player_no = p.id();
            std::vector<int> init_cells = boundary_manager.GetBoundary(allowInTickThread, BACKGROUND_PLAYER, player_no);
            const int N = (int)init_cells.size();

            CaptureBoundary(allowInTickThread, player_no, BACKGROUND_PLAYER, init_cells);

#ifdef SERVER_PACKAGE
            territories.update_player_territory(player_no, N);
            territories.update_player_territory(BACKGROUND_PLAYER, -N);
#endif
        }
    }
}

// ================================================================
// Local world buffer helpers
// ================================================================

void WorldLogicCore::_set_owner(int x, int y, int value)
{
    if (x < 0 || y < 0 || x >= _width || y >= _height)
        return;

    world_data_vector[static_cast<size_t>(y) * static_cast<size_t>(_width) + static_cast<size_t>(x)] =
        static_cast<uint8_t>(value);
}

int WorldLogicCore::_get_owner(int x, int y) const
{
    if (x < 0 || y < 0 || x >= _width || y >= _height)
        return 0;

    return world_data_vector[static_cast<size_t>(y) * static_cast<size_t>(_width) + static_cast<size_t>(x)];
}

// ================================================================
// Snapshot getters (SERVER)
// ================================================================

#ifdef SERVER_PACKAGE

WorldData WorldLogicCore::GetWorldSnapshotCopy()
{
    auto world_ro = shared_state.ReadWorld();
    if (!world_ro) return {};
    return world_ro.get(); // copy
}

std::vector<uint8_t> WorldLogicCore::GetDefeated()
{
    std::vector<uint8_t> defeated;

    auto armyAvailableRO = shared_state.ReadArmyAvailable();
    auto armyOutsideRO = shared_state.ReadArmyOutside();
    auto territoriesRO = shared_state.ReadPlayerTerritories();

    if (!armyAvailableRO || !armyOutsideRO || !territoriesRO)
        return defeated;

    const auto& armies_available_vec = armyAvailableRO.get();
    const auto& armies_outside_vec = armyOutsideRO.get();
    const auto& territories_vec = territoriesRO.get();

    const size_t maxPlayers = std::max({
        armies_available_vec.size(),
        armies_outside_vec.size(),
        territories_vec.size()
        });

    for (uint8_t i = 1; i < maxPlayers; ++i)
    {
        const bool has_available = i < armies_available_vec.size();
        const bool has_outside = i < armies_outside_vec.size();
        const bool has_territory = i < territories_vec.size();

        if (!has_available || !has_outside || !has_territory)
        {
            defeated.push_back(i);
            continue;
        }

        const int total = armies_available_vec[i] + armies_outside_vec[i];
        if (total <= 0 || territories_vec[i] == 0)
            defeated.push_back(i);
    }

    return defeated;
}

std::vector<int> WorldLogicCore::GetArmiesAvailableSnapshotCopy()
{
    auto ro = shared_state.ReadArmyAvailable();
    if (!ro) return {};
    return ro.get(); // copy
}

std::vector<int> WorldLogicCore::GetTerritoriesSnapshotCopy()
{
    auto ro = shared_state.ReadPlayerTerritories();
    if (!ro) return {};
    return ro.get(); // copy
}

std::vector<LabelPos> WorldLogicCore::GetLabelPosSnapshotCopy()
{
    auto ro = shared_state.ReadLabelPos();
    if (!ro) return {};
    return ro.get(); // copy
}

void WorldLogicCore::_defeat_player(int player)
{
    if (player <= 0 || player >= _max_player_count)
        return;

    for (size_t i = 0; i < world_data_vector.size(); ++i)
    {
        if (world_data_vector[i] == player)
            world_data_vector[i] = BACKGROUND_PLAYER;
    }

    territories.set_player_territory(player, 0);
}

#endif // SERVER_PACKAGE

// ================================================================
// Tick functions
// ================================================================

#ifdef SERVER_PACKAGE
void WorldLogicCore::ServerTick(AllowInTickThread allowInTickThread)
{
    std::vector<PlayerAction> boundary_action_queue;
    _boundary_action_queue.clear();

    auto todo_actions = shared_state.ConsumeTickActions();
    if (!todo_actions)
        return;

    for (const auto& action : todo_actions.get())
    {
        int amount = 0;
        const int available = armies.GetPlayerArmiesAvailable(allowInTickThread, action.from_player);
        amount = (action.amount > available) ? available : action.amount;

        armies.UpdatePlayerArmiesAvailable(allowInTickThread, action.from_player, -amount, 0, std::numeric_limits<int>::max());
        armies.UpdatePlayerArmiesOutside(allowInTickThread, action.from_player, amount, 0, std::numeric_limits<int>::max());
        action_manager.AddAction(action);
    }

    action_manager.AddActionCount(static_cast<int>(todo_actions.get().size()));

    const int action_count = action_manager.Preprocess(allowInTickThread);
    if (action_count == -1)
        return;

    std::unordered_map<uint16_t, int> attack_map = action_manager.GetAttackMap(allowInTickThread);
    std::unordered_map<uint16_t, int> send_map = action_manager.GetSendMap(allowInTickThread);

    for (auto it = attack_map.begin(); it != attack_map.end();)
    {
        auto current = it++;
        const uint16_t key = current->first;
        const int amt = current->second;

        const int from = int(key >> 8);
        const int to = int(key & 0xff);

        PlayerAction temp;
        temp.tick = shared_state.ReadTickId(); // <-- IMPORTANT: shared_state
        temp.action_type = 1;
        temp.from_player = from;
        temp.to_player = to;
        temp.amount = amt;

        int repeat = 1;
        if (from == 2) repeat = ATTACK_REPEAT;

        for (int i = 0; i < repeat; i++)
        {
            boundary_action_queue = SimulateAction(allowInTickThread, temp);
            SimulateBoundary(allowInTickThread, boundary_action_queue);

            _boundary_action_queue.insert(
                _boundary_action_queue.end(),
                boundary_action_queue.begin(),
                boundary_action_queue.end()
            );
        }
    }

    for (auto it = send_map.begin(); it != send_map.end();)
    {
        auto current = it++;
        const uint16_t key = current->first;
        const int amt = current->second;
        if (amt <= 0) continue;

        const int from = int(key >> 8);
        const int to = int(key & 0xff);

        PlayerAction temp;
        temp.tick = shared_state.ReadTickId(); // <-- IMPORTANT: shared_state
        temp.action_type = 2;
        temp.from_player = from;
        temp.to_player = to;
        temp.amount = amt;

        SimulateAction(allowInTickThread, temp);
    }

    AddArmiesPerTick(allowInTickThread);
}
#else
void WorldLogicCore::ClientTick(AllowInTickThread allowInTickThread)
{
    std::vector<PlayerAction> boundaryPlayerActions = ConsumeBoundaryPlayerActions(allowInTickThread);
    SimulateBoundary(allowInTickThread, boundaryPlayerActions);
    _boundary_action_queue.clear();
}
#endif // SERVER_PACKAGE

// ================================================================
// Consume boundary action batches
// ================================================================

#ifdef SERVER_PACKAGE
std::vector<PlayerAction> WorldLogicCore::ConsumeBoundaryPlayerActions()
{
    std::vector<PlayerAction> result;

    while (true)
    {
        auto batch = shared_state.ConsumeTickBoundaryActions();
        if (!batch)
            break;

        auto& actions = batch->boundary_actions;

        result.insert(
            result.end(),
            std::make_move_iterator(actions.begin()),
            std::make_move_iterator(actions.end())
        );
    }

    return result;
}
#else
std::vector<PlayerAction> WorldLogicCore::ConsumeBoundaryPlayerActions(AllowInTickThread allowInTickThread)
{
    std::vector<PlayerAction> result;

    while (true)
    {
        auto batch = shared_state.ConsumeTickBoundaryActions(allowInTickThread);
        if (!batch)
            break;

        auto& actions = batch->boundary_actions;

        result.insert(
            result.end(),
            std::make_move_iterator(actions.begin()),
            std::make_move_iterator(actions.end())
        );
    }

    return result;
}
#endif // SERVER_PACKAGE

// ================================================================
// Simulation (SERVER)
// ================================================================

#ifdef SERVER_PACKAGE

void WorldLogicCore::AddArmiesPerTick(AllowInTickThread allowInTickThread)
{
    for (size_t i = 1; i < static_cast<size_t>(_max_player_count); ++i)
    {
        const int territory = territories.GetPlayerTerritory(allowInTickThread, static_cast<int>(i));
        if (territory == 0)
        {
            _players[i].kill(allowInTickThread, GetTickId(allowInTickThread));
        }

        const int army_limit = territory * armies.GetArmyPixelLimit();
        const int addAmount = _get_armie_delta_per_tick(territory);

        const int nextAvail = std::min(
            army_limit,
            armies.GetPlayerArmiesAvailable(allowInTickThread, static_cast<int>(i)) + addAmount
        );

        armies.SetPlayerArmiesAvailable(allowInTickThread, static_cast<int>(i), nextAvail);
    }
}

int WorldLogicCore::_get_armie_delta_per_tick(int land_size)
{
    return land_size * armies.GetArmyGrowRate();
}

std::vector<PlayerAction> WorldLogicCore::SimulateAction(AllowInTickThread allowInTickThread, PlayerAction& act)
{
    std::vector<PlayerAction> action_queue;

    // TYPE 1: ATTACK
    if (act.action_type == 1)
    {
        const int from = act.from_player;
        const int to = act.to_player;

        if (from <= 0 || from >= _max_player_count) return action_queue;
        if (to < 0 || to >= _max_player_count) return action_queue;

        std::vector<int> cells = boundary_manager.GetBoundary(allowInTickThread, to, from);
        std::sort(cells.begin(), cells.end());

        const int N = (int)cells.size();
        if (N == 0)
        {
            armies.UpdatePlayerArmiesOutside(allowInTickThread, from, -act.amount, 0);
            armies.UpdatePlayerArmiesAvailable(allowInTickThread, from, act.amount, 0);

            act.amount = 0;
            action_manager.UpdateActionAmount(allowInTickThread, act.action_type, act.from_player, act.to_player, act.amount);
            return action_queue;
        }

        const int total_cost = CalculateRequiredAmount(allowInTickThread, cells, to);

        // PARTIAL DAMAGE
        if (act.amount < total_cost)
        {
            if (to != BACKGROUND_PLAYER)
            {
                armies.UpdatePlayerArmiesAvailable(allowInTickThread, to, -act.amount, 0);
            }

            armies.UpdatePlayerArmiesOutside(allowInTickThread, from, -act.amount, 0);

            act.amount = 0;
            action_manager.UpdateActionAmount(allowInTickThread, act.action_type, act.from_player, act.to_player, act.amount);
            return action_queue;
        }

        // FULL CAPTURE
        act.amount -= total_cost;
        armies.UpdatePlayerArmiesOutside(allowInTickThread, from, -total_cost, 0);

        PlayerAction act_vec;
        act_vec.from_player = from;
        act_vec.to_player = to;
        act_vec.action_type = act.action_type;
        action_queue.push_back(act_vec);

        territories.update_player_territory(to, -N);
        territories.update_player_territory(from, N);

        action_manager.UpdateActionAmount(allowInTickThread, act.action_type, act.from_player, act.to_player, act.amount);
        return action_queue;
    }
    // TYPE 2: SEND
    else if (act.action_type == 2)
    {
        const int from = act.from_player;
        const int to = act.to_player;

        if (from <= 0 || from >= _max_player_count) return action_queue;
        if (to <= 0 || to >= _max_player_count) return action_queue;

        const int send_amt = std::min(act.amount, armies.GetPlayerArmiesAvailable(allowInTickThread, from));
        armies.UpdatePlayerArmiesAvailable(allowInTickThread, to, send_amt, 0);

        act.amount = 0;
        action_manager.UpdateActionAmount(allowInTickThread, act.action_type, act.from_player, act.to_player, act.amount);
        return action_queue;
    }

    return action_queue;
}

int WorldLogicCore::GetCellDefense(AllowInTickThread allowInTickThread, int player)
{
    if (player == BACKGROUND_PLAYER)
        return armies.GetDefenseBase();

    const int army = std::max(0, armies.GetPlayerArmiesAvailable(allowInTickThread, player));
    const int cells = territories.GetPlayerTerritory(allowInTickThread, player);

    if (cells <= 0)
        return armies.GetDefenseBase();

    const int result = army * armies.GetDefenseRate() / 100 / cells;
    return std::max(result, armies.GetDefenseBase());
}

int WorldLogicCore::CalculateRequiredAmount(AllowInTickThread allowInTickThread, const std::vector<int>& boundary, int to)
{
    const int N = (int)boundary.size();
    const int cell_defense = GetCellDefense(allowInTickThread, to);
    return N * cell_defense;
}

std::vector<LabelPos> WorldLogicCore::_calculate_label_pos()
{
    std::vector<LabelPos> labelPos;
    labelPos.resize(_players.size() + 1);

    _rebuilder.rebuild(GetWorldSnapshotCopy());

    for (int p = 0; p <= (int)_players.size(); ++p)
    {
        const auto& pos = _rebuilder.getPlacement(p);
        if (pos.size > 0)
        {
            labelPos[p] = LabelPos{ pos.tileIndex, pos.size };
        }
    }

    return labelPos;
}

void WorldLogicCore::_start_label_thread()
{
    _label_thread->start();
}

void WorldLogicCore::_stop_label_thread()
{
    _label_thread->stop();
}

void WorldLogicCore::AddActions(std::vector<PlayerAction> actions)
{
    shared_state.PublishTickActions(actions);
}

#endif // SERVER_PACKAGE

// ================================================================
// Boundaries snapshot (CLIENT)
// ================================================================

#ifndef SERVER_PACKAGE
PlayerBoundaryMap WorldLogicCore::GetAllBoundaries()
{
    auto boundaries_ro = shared_state.ReadBoundaries();
    if (!boundaries_ro)
        return {};

    const BoundaryData& boundaries = boundaries_ro.get();

    PlayerBoundaryMap result;

    for (const auto& [boundaryKey, pixels] : boundaries)
    {
        auto [owner, neighbor] = BoundaryManager::_splitKey(boundaryKey);

        auto& dst = result[owner];
        dst.insert(dst.end(), pixels.begin(), pixels.end());
    }

    return result;
}
#endif // !SERVER_PACKAGE

// ================================================================
// Misc
// ================================================================

const std::vector<int> WorldLogicCore::_get_territories_with_loop()
{
    std::vector<int> counts(_max_player_count, 0);

    for (uint8_t owner : world_data_vector)
    {
        if (owner < _max_player_count)
            counts[owner]++;
    }

    return counts;
}

GameState WorldLogicCore::GetGameState()
{
    return shared_state.ReadGameState();
}

#ifdef SERVER_PACKAGE
PlayersData WorldLogicCore::GetPlayersCopy()
{
    auto ro = shared_state.ReadPlayers();
    if (!ro) return {};
    return ro.get(); // copy
}
#endif

const PlayersData& WorldLogicCore::GetPlayers(AllowInTickThread allowInTickThread)
{
    (void)allowInTickThread;
    return _players;
}

ActionData WorldLogicCore::TakeBoundaryActionQueue(AllowInTickThread allowInTickThread)
{
    (void)allowInTickThread;
    ActionData result;
    result.swap(_boundary_action_queue);
    return result;
}

void WorldLogicCore::SimulateBoundary(
    AllowInTickThread allowInTickThread,
    const std::vector<PlayerAction>& action_queue
)
{
    if (action_queue.empty())
        return;

    for (const PlayerAction& act : action_queue)
    {
        const int from = act.from_player;
        const int to = act.to_player;

        std::vector<int> cells = boundary_manager.GetBoundary(allowInTickThread, to, from);
        CaptureBoundary(allowInTickThread, from, to, cells);
    }
}

// ================================================================
// TickId (UPDATED: delegate to SharedState)
// ================================================================

int WorldLogicCore::GetTickId(AllowInTickThread allowInTickThread)
{
    (void)allowInTickThread;
    return shared_state.ReadTickId();
}

int WorldLogicCore::SetTickId(AllowInTickThread allowInTickThread, int tick_id)
{
    
    return tick_id;
}

// ================================================================
// Boundary capture
// ================================================================

void WorldLogicCore::CaptureBoundary(
    AllowInTickThread allowInTickThread,
    int attacker,
    int defender,
    const std::vector<int>& capturedCells
)
{
    std::vector<int> cells_buffer = capturedCells;

    boundary_manager.UpdateBoundary(allowInTickThread, attacker, defender, {});
    boundary_manager.UpdateBoundary(allowInTickThread, defender, attacker, {});

    for (int idx : cells_buffer)
    {
        if (world_data_vector.size() == 0) {
            int a = 1;
        }
        if (world_data_vector[static_cast<size_t>(idx)] != defender)
            continue;
        world_data_vector[static_cast<size_t>(idx)] = static_cast<uint8_t>(attacker);
    }

    for (int idx : cells_buffer)
    {
        for (int n : _get_neighbour_indices(idx))
        {
            const int neigh = world_data_vector[static_cast<size_t>(n)];
            if (neigh == attacker)
                continue;

            if (neigh == defender)
            {
                boundary_manager.InsertCell(allowInTickThread, attacker, defender, idx);
                boundary_manager.InsertCell(allowInTickThread, defender, attacker, n);
                continue;
            }

            boundary_manager.RemoveCell(allowInTickThread, defender, neigh, idx);
            boundary_manager.RemoveCell(allowInTickThread, neigh, defender, n);

            for (int n_again : _get_neighbour_indices(n))
            {
                const int n_again_val = world_data_vector[static_cast<size_t>(n_again)];
                if (n_again_val == neigh) continue;

                boundary_manager.InsertCell(allowInTickThread, n_again_val, neigh, n_again);
                boundary_manager.InsertCell(allowInTickThread, neigh, n_again_val, n);
            }

            boundary_manager.InsertCell(allowInTickThread, attacker, neigh, idx);
            boundary_manager.InsertCell(allowInTickThread, neigh, attacker, n);
        }
    }
}

std::vector<Pixel> WorldLogicCore::_get_neighbour_indices(Pixel pixel)
{
    std::vector<Pixel> out;
    out.reserve(4);

    const AxisPos x = pixel % _width;
    const AxisPos y = pixel / _width;

    if (x > 0) out.push_back(pixel - 1);
    if (x < _width - 1) out.push_back(pixel + 1);
    if (y > 0) out.push_back(pixel - _width);
    if (y < _height - 1) out.push_back(pixel + _width);

    return out;
}

// ================================================================
// Snapshot owner lookup (uses SharedState world snapshot)
// ================================================================

PlayerId WorldLogicCore::GetOwner(AxisPos x, AxisPos y) const
{
    auto world_ro = shared_state.ReadWorld();
    if (!world_ro) return -1;

    const auto& vec = world_ro.get();

    const size_t index =
        static_cast<size_t>(y) * static_cast<size_t>(_width) +
        static_cast<size_t>(x);

    if (index >= vec.size())
        return -1;

    return static_cast<PlayerId>(vec[index]);
}

// ================================================================
// Thread start/stop
// ================================================================

void WorldLogicCore::_start_tick_thread()
{
    _tick_thread->start();
}

void WorldLogicCore::_stop_tick_thread()
{
    _tick_thread->stop();
}

// ================================================================
// Hash / neighbours
// ================================================================

std::string WorldLogicCore::_get_state_hash() const
{
    SHA256 sha;

    sha.update(
        reinterpret_cast<const uint8_t*>(world_data_vector.data()),
        world_data_vector.size() * sizeof(world_data_vector[0])
    );

    const std::array<uint8_t, 32> digest = sha.digest();
    return SHA256::toString(digest);
}

std::vector<uint8_t> WorldLogicCore::GetNeighbours(uint8_t playerNo) const
{
    std::unordered_set<uint8_t> unique;

    auto keys_ro = shared_state.ReadKeys();
    if (!keys_ro) return {};

    for (uint16_t key : keys_ro.get())
    {
        const int owner = key >> 8;
        const uint8_t neigh = static_cast<uint8_t>(key & 0xFF);

        if (owner == playerNo && neigh != playerNo)
            unique.insert(neigh);
    }

    return std::vector<uint8_t>(unique.begin(), unique.end());
}
