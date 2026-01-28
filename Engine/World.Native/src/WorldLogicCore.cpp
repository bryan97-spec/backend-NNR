#include "WorldLogicCore.h"
#include <cstring>
#include <algorithm>
#include <unordered_set>
#include <numeric>
#include <iostream>
#include <functional>
#include "ReadOnlyWrapper.h"

#ifdef SERVER_PACKAGE
WorldLogicCore::WorldLogicCore(int w, int h, int max_player_count, int initial_army_size, int army_grow, int pixel_limit, int defense_rate, int defense_base, int background_player, int attack_repeat)
    : boundary_manager(w, h),
    territories(max_player_count, w* h),
    armies(max_player_count, initial_army_size, defense_base, defense_rate, army_grow, pixel_limit),
    _width(w),
    _height(h),
    _max_player_count(max_player_count),
    _tick_thread(std::make_unique<TickThread>(*this, TICK_MILLISECONDS)),
    _label_thread(std::make_unique<LabelThread>(*this, TICK_MILLISECONDS* LABEL_THREAD_HOP_COUNT)),
    _rebuilder(PlayerNameRebuilder(w, h, max_player_count))
{
    world_data_vector.resize(w * h, BACKGROUND_PLAYER);
    action_manager.Clear();
    shared_state.SetGameState(GameState::InitializingWorldLogicCore);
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
    StopWorld();     // MUST stop before destruction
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
    if (_initialized)
        return;

    // Dimensions
    _width = w;
    _height = h;
    _max_player_count = max_player_count;

    // Core systems
    boundary_manager = BoundaryManager(w, h);
    
    // World buffer
    world_data_vector.clear();
    world_data_vector.resize(static_cast<size_t>(w * h), background_player);

    // State & actions
    action_manager.Clear();
    shared_state.SetGameState(GameState::InitializingWorldLogicCore);

    // Threads (LAST — after state is valid)
    _tick_thread = std::make_unique<TickThread>(*this, TICK_MILLISECONDS);
    
    _initialized = true;
}
#endif // !SERVER_PACKAGE



GameState WorldLogicCore::StartWorld() {
    _start_tick_thread();

#ifdef SERVER_PACKAGE
    _start_label_thread();
#endif // SERVER_PACKAGE

    while (true)
    {
        GameState state = shared_state.ReadGameState();
        if (state == GameState::Running)
            return state;

        std::this_thread::sleep_for(std::chrono::milliseconds(10));
    }
}

void WorldLogicCore::StopWorld() {
    _stop_tick_thread();
#ifdef SERVER_PACKAGE
    _stop_label_thread();
#endif // SERVER_PACKAGE

}

#ifndef SERVER_PACKAGE
void WorldLogicCore::AddBoundaryActions(std::vector<PlayerAction> actions) {
    shared_state.PublishBoundaryActions(actions);
}
#endif // !SERVER_PACKAGE


void WorldLogicCore::InitPlayers(const std::vector<Player>& players) 
{
    shared_state.SetGameState(GameState::InitPlayers);
    _players = players;
}

void WorldLogicCore::PreparePlayers(AllowInTickThread allowInTickThread) {
    std::fill(world_data_vector.begin(), world_data_vector.end(), 0); // Initialize all pixels as background players' land

#ifdef SERVER_PACKAGE
    territories.set_player_territory(0, _width * _height);

#endif // SERVER_PACKAGE

    for (const Player& p : _players) {
        int x = p.x();
        int y = p.y();
        if (x == 0 && y == 0) continue;
        int player_no = p.id();
#ifdef SERVER_PACKAGE
        territories.set_player_territory(player_no, 0);
#endif // SERVER_PACKAGE

        int idx = y * _width + x;
        if (_get_owner(x, y) == BACKGROUND_PLAYER)
        {
            _set_owner(x, y, player_no);

#ifdef SERVER_PACKAGE
            territories.update_player_territory(player_no, 1);
            territories.update_player_territory(BACKGROUND_PLAYER, -1);
#endif // SERVER_PACKAGE

            boundary_manager.InsertCell(allowInTickThread, player_no, BACKGROUND_PLAYER, idx);

            for (int neigh_idx : _get_neighbour_indices(idx))
            {
                boundary_manager.InsertCell(allowInTickThread, BACKGROUND_PLAYER, player_no, neigh_idx);
            }
        }
    }
    for (int i = 0; i < 5; i++) {
        for (const Player& p : _players) {
        int player_no = p.id();
            std::vector<int> init_cells = boundary_manager.GetBoundary(allowInTickThread, BACKGROUND_PLAYER, player_no);
            int N = (int)init_cells.size();
            CaptureBoundary(allowInTickThread, player_no, BACKGROUND_PLAYER, init_cells);

#ifdef SERVER_PACKAGE
            territories.update_player_territory(player_no, N);
            territories.update_player_territory(BACKGROUND_PLAYER, - N);
#endif // SERVER_PACKAGE

        }
    }
}

void WorldLogicCore::_set_owner(int x, int y, int value) {
    if (x < 0 || y < 0 || x >= _width || y >= _height)
        return;
    world_data_vector[y * _width + x] = static_cast<uint8_t>(value);
}

int WorldLogicCore::_get_owner(int x, int y) const {
    if (x < 0 || y < 0 || x >= _width || y >= _height)
        return 0;
    return world_data_vector[y * _width + x];
}

#ifdef SERVER_PACKAGE

std::vector<uint8_t> WorldLogicCore::GetWorldSnapshotCopy()
{
    auto world_ro = shared_state.ReadWorld();
    if (!world_ro) return {};

    const auto& vec = world_ro.get();
    return vec;
}


std::vector<uint8_t> WorldLogicCore::GetDefeated()
{
    std::vector<uint8_t> defeated;

    const auto& armies_available_vec = shared_state.ReadArmyAvailable().get();
    const auto& armies_outside_vec = shared_state.ReadArmyOutside().get();
    const auto& territories_vec = shared_state.ReadPlayerTerritories().get();

    (void)armies_available_vec; // keep if used later

    for (uint8_t i = 1; i < armies_available_vec.size(); ++i)
    {
        const int total =
            armies_available_vec[i] + armies_outside_vec[i];

        if (total < 0 || territories_vec[i] == 0)
        {
            defeated.push_back(i);
        }
    }
    return defeated;
}



std::vector<int> WorldLogicCore::GetArmiesAvailableSnapshotCopy() {
    const auto& vec = shared_state.ReadArmyAvailable().get();
    return vec;
}


std::vector<int> WorldLogicCore::GetTerritoriesSnapshotCopy()
{
    const auto& vec = shared_state.ReadPlayerTerritories().get();
    return vec;
}

std::vector<LabelPos> WorldLogicCore::GetLabelPosSnapshotCopy() {
    const auto& vec = shared_state.ReadLabelPos().get();
    return vec;
}

void WorldLogicCore::_defeat_player(int player) {
    if (player <= 0 || player >= _max_player_count)
        return;

    // Remove territory
    for (size_t i = 0; i < world_data_vector.size(); ++i) {
        if (world_data_vector[i] == player)
            world_data_vector[i] = BACKGROUND_PLAYER;
    }

    // Wipe armies
    //_player_armies_available[player] = 0;
    //_player_armies_outside[player] = 0;

    // Wipe territory count
    territories.set_player_territory(player, 0);

}
#endif // SERVER_PACKAGE




// ------------------------------------------------
// Placeholder tick / logic functions
// ------------------------------------------------

#ifdef SERVER_PACKAGE
void WorldLogicCore::ServerTick(AllowInTickThread allowInTickThread) {
    std::vector<PlayerAction> boundary_action_queue;
    _boundary_action_queue.clear();
    auto todo_actions = shared_state.ConsumeTickActions();
    if (!todo_actions) {
        return; // nothing to process
    }

    for (const auto& action : todo_actions.get()) {

        int amount = 0;

        int available = armies.GetPlayerArmiesAvailable(allowInTickThread, action.from_player);
        if (action.amount > available)
        {
            amount = available;
        }
        else {
            amount = action.amount;
        }

        armies.UpdatePlayerArmiesAvailable(allowInTickThread, action.from_player, -amount, 0, std::numeric_limits<int>::max());
        armies.UpdatePlayerArmiesOutside(allowInTickThread, action.from_player, amount, 0, std::numeric_limits<int>::max());
        action_manager.AddAction(action);

    }

    action_manager.AddActionCount(todo_actions->size());

    int action_count = action_manager.Preprocess(allowInTickThread);
    if (action_count == -1) {
        return;
    }
    std::unordered_map<uint16_t, int> attack_map = action_manager.GetAttackMap(allowInTickThread);
    std::unordered_map<uint16_t, int> send_map = action_manager.GetSendMap(allowInTickThread);
    // int flag = 0;
    for (auto it = attack_map.begin(); it != attack_map.end();)
    {
        auto current = it++;
        uint16_t key = current->first;
        int& amt = current->second;


        int from = (int)(key >> 8);
        int to = (int)(key & 0xff);

        PlayerAction temp;
        temp.tick = shared_state.ReadTick();
        temp.action_type = 1;
        temp.from_player = from;
        temp.to_player = to;
        temp.amount = amt;


        int repeat = 1;
        if (from == 2) repeat = ATTACK_REPEAT;
        for (int i = 0; i < repeat;i++) {
            boundary_action_queue = SimulateAction(allowInTickThread, temp);

            SimulateBoundary(allowInTickThread, boundary_action_queue);

            _boundary_action_queue.insert(
                _boundary_action_queue.end(),
                boundary_action_queue.begin(),
                boundary_action_queue.end()
            );

        }
    }
    // ======================================================
    // 3) SIMULATE ALL SEND ACTIONS
    // ======================================================
    for (auto it = send_map.begin(); it != send_map.end();)
    {
        auto current = it++;
        uint16_t key = current->first;
        int amt = current->second;
        if (amt <= 0) continue;

        int from = (int)(key >> 8);
        int to = (int)(key & 0xff);

        PlayerAction temp;
        temp.tick = shared_state.ReadTick();
        temp.action_type = 2;
        temp.from_player = from;
        temp.to_player = to;
        temp.amount = amt;


        SimulateAction(allowInTickThread, temp);
    }

    AddArmiesPerTick(allowInTickThread);

}

#else
void WorldLogicCore::ClientTick(AllowInTickThread allowInTickThread) {
    std::vector<PlayerAction> boundaryPlayerActions = ConsumeBoundaryPlayerActions(allowInTickThread);
    SimulateBoundary(allowInTickThread, boundaryPlayerActions);
    _boundary_action_queue.clear();
}
#endif // SERVER_PACKAGE

#ifdef SERVER_PACKAGE
std::vector<PlayerAction>
WorldLogicCore::ConsumeBoundaryPlayerActions()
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
std::vector<PlayerAction>
WorldLogicCore::ConsumeBoundaryPlayerActions(AllowInTickThread allowInTickThread)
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


#ifdef SERVER_PACKAGE
void WorldLogicCore::AddArmiesPerTick(AllowInTickThread allowInTickThread) {
    // Skip player 0 (background)
    for (size_t i = 1; i < _max_player_count; ++i) {
        int territory = territories.GetPlayerTerritory(allowInTickThread, i);
        int army_limit = territory * armies.GetArmyPixelLimit();
        int addAmount = _get_armie_delta_per_tick(territory);
        armies.SetPlayerArmiesAvailable(allowInTickThread, i, std::min(army_limit, armies.GetPlayerArmiesAvailable(allowInTickThread, i) + addAmount));
    }
}

int WorldLogicCore::_get_armie_delta_per_tick(int land_size) {
    return land_size * armies.GetArmyGrowRate();
}

std::vector<PlayerAction> WorldLogicCore::SimulateAction(AllowInTickThread allowInTickThread, PlayerAction& act) {

    std::vector<PlayerAction> action_queue;
    // ===========================================================
    //  TYPE 1: ATTACK
    // ===========================================================
    if (act.action_type == 1)
    {
        int from = act.from_player;
        int to = act.to_player;

        // 1) Ensure valid players
        if (from <= 0 || from >= _max_player_count) return action_queue;
        if (to < 0 || to >= _max_player_count) return action_queue;

        // 4) Determine attackable cell
        std::vector<int> cells = boundary_manager.GetBoundary(allowInTickThread, to, from);
        std::sort(cells.begin(), cells.end());
        std::vector<int> from_cells = boundary_manager.GetBoundary(allowInTickThread, from, to);

        int N = (int)cells.size();

        if (N == 0)
        {
            armies.UpdatePlayerArmiesOutside(allowInTickThread, from, -act.amount, 0);
            armies.UpdatePlayerArmiesAvailable(allowInTickThread, from, act.amount, 0);
            act.amount = 0;
            action_manager.UpdateActionAmount(
                allowInTickThread,
                act.action_type,
                act.from_player,
                act.to_player,
                act.amount
            );

            return action_queue;
        }

        // 5) Compute defense cost
        int total_cost = CalculateRequiredAmount(allowInTickThread, cells, to);


        // ======================================================
        // PARTIAL DAMAGE
        // ======================================================
        if (act.amount < total_cost)
        {
            // Damage enemy home armies (never touch background)
            if (to != BACKGROUND_PLAYER) {
                //armies._update_player_armies_available(to, -act.amount, 0);
                armies.UpdatePlayerArmiesAvailable(allowInTickThread, to, -act.amount, 0);
                //_player_armies_available[to] =
                  //  _player_armies_available[to] - act.amount;
            }

            // All attacking troops die
            //armies._update_player_armies_outside(from, -act.amount, 0);
            armies.UpdatePlayerArmiesOutside(allowInTickThread, from, -act.amount, 0);

            act.amount = 0;
            action_manager.UpdateActionAmount(
                allowInTickThread,
                act.action_type,
                act.from_player,
                act.to_player,
                act.amount
            );
            return action_queue;
        }

        // ======================================================
        // FULL CAPTURE
        // ======================================================
        act.amount -= total_cost;
        //armies._update_player_armies_outside(from, -total_cost, 0);
        armies.UpdatePlayerArmiesOutside(allowInTickThread, from, -total_cost, 0);
        PlayerAction act_vec;
        act_vec.from_player = from;
        act_vec.to_player = to;
        act_vec.action_type = act.action_type;

        action_queue.push_back(act_vec);

        territories.update_player_territory(to, -N);
        territories.update_player_territory(from, N);

        if (to != BACKGROUND_PLAYER) {
            //armies._update_player_armies_outside(from, -total_cost, 0);
            armies.UpdatePlayerArmiesOutside(allowInTickThread, from, -total_cost, 0);
        }

        // Add attacker territory
        action_manager.UpdateActionAmount(
            allowInTickThread,
            act.action_type,
            act.from_player,
            act.to_player,
            act.amount
        );
        return action_queue;
    }

    // ===========================================================
    // TYPE 2: SEND ( non-combat troop move )
    // ===========================================================
    else if (act.action_type == 2)
    {
        int from = act.from_player;
        int to = act.to_player;

        if (from <= 0 || from >= _max_player_count) return action_queue;
        if (to <= 0 || to >= _max_player_count) return action_queue;

        int send_amt = std::min(act.amount, armies.GetPlayerArmiesAvailable(allowInTickThread, from));
        //armies._update_player_armies_available(to, send_amt, 0);
        armies.UpdatePlayerArmiesAvailable(allowInTickThread, to, send_amt, 0);
        act.amount = 0;
        action_manager.UpdateActionAmount(
            allowInTickThread,
            act.action_type,
            act.from_player,
            act.to_player,
            act.amount
        );
        return action_queue;
    }

    return action_queue;
}

int WorldLogicCore::GetCellDefense(AllowInTickThread allowInTickThread, int player) {
    if (player == BACKGROUND_PLAYER)
        return armies.GetDefenseBase();

    //int army = std::max(0, _player_armies_available[player]);
    int army = std::max(0, armies.GetPlayerArmiesAvailable(allowInTickThread, player));
    int cells = territories.GetPlayerTerritory(allowInTickThread, player);

    if (cells <= 0)
        return armies.GetDefenseBase();

    int result = army * armies.GetDefenseRate() / 100 / cells;
    return std::max(result, armies.GetDefenseBase());
}


int WorldLogicCore::CalculateRequiredAmount(AllowInTickThread allowInTickThread, const std::vector<int>& boundary, int to)
{
    int N = boundary.size();
    int cell_defense = GetCellDefense(allowInTickThread, to);
    int total_cost = N * cell_defense;
    return total_cost;
}


std::vector<LabelPos> WorldLogicCore::_calculate_label_pos() {
    std::vector<LabelPos> _labelPos;
    _labelPos.resize(_players.size() + 1);

    _rebuilder.rebuild(world_data_vector);

    for (int p = 0; p <= _players.size(); ++p)
    {
        const auto& pos = _rebuilder.getPlacement(p);
        if (pos.size > 0)
        {
            _labelPos[p] = LabelPos{ pos.tileIndex, pos.size };
            // draw name at (pos.nameX, pos.nameY)
            // with size = pos.size
        }
    }

    return _labelPos;
}

void WorldLogicCore::_start_label_thread()
{
    _label_thread->start();
}

void WorldLogicCore::_stop_label_thread() {
    _label_thread->stop();
}

void WorldLogicCore::AddActions(std::vector<PlayerAction> actions) {
    shared_state.PublishTickActions(actions);
}

#endif // SERVER_PACKAGE






const std::vector<int> WorldLogicCore::_get_territories_with_loop()
{
    std::vector<int> counts(_max_player_count, 0);

    for (uint8_t owner : world_data_vector)
    {
        if (owner < _max_player_count)
        {
            counts[owner]++;
        }
    }

    return counts;
}






GameState WorldLogicCore::GetGameState() {
    return shared_state.ReadGameState();
}





std::vector<PlayerAction> WorldLogicCore::GetBoundaryActionQueue(AllowInTickThread allowInTickThread)
{
    return _boundary_action_queue;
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
        int from = act.from_player;
        int to = act.to_player;

        std::vector<int> cells =
            boundary_manager.GetBoundary(allowInTickThread, to, from);

        CaptureBoundary(allowInTickThread, from, to, cells);
    }
}





void WorldLogicCore::CaptureBoundary(
    AllowInTickThread allowInTickThread,
    int attacker,
    int defender,
    const std::vector<int>& capturedCells)
{
    std::vector<int> cells_buffer = capturedCells;
    boundary_manager.UpdateBoundary(allowInTickThread, attacker, defender, {});
    boundary_manager.UpdateBoundary(allowInTickThread, defender, attacker, {});
    for (int idx : cells_buffer) {
        if (world_data_vector[idx] != defender)
            continue;
        world_data_vector[idx] = attacker;
    }
    for (int idx : cells_buffer)
    {
        for (int n : _get_neighbour_indices(idx))
        {
            int neigh = world_data_vector[n];
            if(neigh == attacker) {
                continue;
            }
            if (neigh == defender) {
                boundary_manager.InsertCell(allowInTickThread, attacker, defender, idx);
                boundary_manager.InsertCell(allowInTickThread, defender, attacker, n);
                continue;
            }

            boundary_manager.RemoveCell(allowInTickThread, defender, neigh, idx);
            boundary_manager.RemoveCell(allowInTickThread, neigh, defender, n);
            for (int n_again : _get_neighbour_indices(n))
            {
                int n_again_val = world_data_vector[n_again];
                if (n_again_val == neigh) continue;
                boundary_manager.InsertCell(allowInTickThread, n_again_val, neigh, n_again);
                boundary_manager.InsertCell(allowInTickThread, neigh, n_again_val, n);
            }
            boundary_manager.InsertCell(allowInTickThread, attacker, neigh, idx);
            boundary_manager.InsertCell(allowInTickThread, neigh, attacker, n);

        }
    }
}

std::vector<int> WorldLogicCore::_get_neighbour_indices(int idx)
{
    std::vector<int> out;
    out.reserve(4);

    int x = idx % _width;
    int y = idx / _width;

    // Left
    if (x > 0)
        out.push_back(idx - 1);

    // Right
    if (x < _width - 1)
        out.push_back(idx + 1);

    // Up
    if (y > 0)
        out.push_back(idx - _width);

    // Down
    if (y < _height - 1)
        out.push_back(idx + _width);

    return out;
}


//int WorldLogicCore::GetOwner(int x, int y) const {
//    const auto& vec = shared_state.ReadWorld().get();
//    size_t index = static_cast<size_t>(y) * _width + x;
//    if (index >= vec.size())
//        return -1;
//    return static_cast<int>(vec[index]);
//}

int WorldLogicCore::GetOwner(int x, int y) const
{
    auto world_ro = shared_state.ReadWorld();     
    if (!world_ro) return -1;

    const auto& vec = world_ro.get();

    size_t index = static_cast<size_t>(y) * static_cast<size_t>(_width) + static_cast<size_t>(x);

    if (index >= vec.size())   
        return -1;

    return static_cast<int>(vec[index]);
}


void WorldLogicCore::_start_tick_thread()
{
    _tick_thread->start();
}

void WorldLogicCore::_stop_tick_thread() {
    _tick_thread->stop();
}


std::string WorldLogicCore::_get_state_hash() const {
    SHA256 sha;

    // 1) Hash world data
    sha.update(world_data_vector.data(), world_data_vector.size());

    // Finalize and get digest
    std::array<uint8_t, 32> digest = sha.digest();
    return SHA256::toString(digest);
}

std::vector<uint8_t> WorldLogicCore::GetNeighbours(uint8_t playerNo) const
{
    std::unordered_set<uint8_t> unique;

    auto keys_ro = shared_state.ReadKeys();              // ThreadReadOnly<BoundaryKeySet>
    if (!keys_ro) return {};                // no keys published yet

    for (uint16_t key : keys_ro.get())            // iterate safely
    {
        int owner = key >> 8;
        uint8_t neigh = static_cast<uint8_t>(key & 0xFF);

        if (owner == playerNo && neigh != playerNo)
            unique.insert(neigh);
    }

    return std::vector<uint8_t>(unique.begin(), unique.end());
}
