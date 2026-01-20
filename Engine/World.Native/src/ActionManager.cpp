#include "ActionManager.h"
#include <algorithm>
#include "ReadOnlyWrapper.h"

void ActionManager::Clear() {
    _actions.clear();
}

void ActionManager::AddAction(const PlayerAction act) {
    _actions.push_back(act);
}
void ActionManager::AddActionCount(int count) {
    _action_count_queue.push(count);
}
std::vector<PlayerAction>& ActionManager::_get_actions() {
    return _actions;
}

const std::vector<PlayerAction>& ActionManager::_get_actions() const {
    return _actions;
}

#ifdef SERVER_PACKAGE


void ActionManager::_update_action_amount(int action_type, int from, int to, int new_amount)
{
    uint16_t key = _make_key(from, to);

    if (action_type == 1) // ATTACK
    {
        if (new_amount <= 0)
            _attack_map.erase(key);
        else
            _attack_map[key] = new_amount;
    }
    else if (action_type == 2) // SEND
    {
        if (new_amount <= 0)
            _send_map.erase(key);
        else
            _send_map[key] = new_amount;
    }
}

int ActionManager::_preprocess()
{
    if (_action_count_queue.empty())
        return -1;

    // number of actions assigned to this tick
    int count = _action_count_queue.front();
    _action_count_queue.pop();

    if ((int)_actions.size() < count) count = (int)_actions.size();

    if (count <= 0) return 0;

    // ==============================
    // Process the first N actions
    // ==============================
    int tick = _actions[0].tick;
    for (int i = 0; i < count; ++i)
    {
        PlayerAction act = _actions[i];

        int from = act.from_player;
        int to = act.to_player;
        int amt = act.amount;
        if (amt <= 0) continue;

        uint16_t key_fwd = _make_key(from, to);
        uint16_t key_rev = _make_key(to, from);

        // -----------------------------------------
        // ATTACK LOGIC
        // -----------------------------------------
        if (act.action_type == 1)
        {
            // merge same direction
            if (_attack_map.count(key_fwd)) {
                _attack_map[key_fwd] += amt;
                continue;
            }

            // cancel opposite
            if (_attack_map.count(key_rev))
            {
                int& rev_amt = _attack_map[key_rev];

                if (rev_amt > amt) {
                    rev_amt -= amt;
                    continue;
                }
                else if (rev_amt < amt) {
                    _attack_map[key_fwd] = amt - rev_amt;
                    _attack_map.erase(key_rev);
                    continue;
                }
                else {
                    _attack_map.erase(key_rev);
                    continue;
                }
            }

            // new attack
            _attack_map[key_fwd] = amt;
        }

        // -----------------------------------------
        // SEND LOGIC
        // -----------------------------------------
        else if (act.action_type == 2)
        {
            if (_send_map.count(key_fwd)) {
                _send_map[key_fwd] += amt;
                continue;
            }

            _send_map[key_fwd] = amt;
        }
    }

    // ==============================
    // Remove processed actions
    // ==============================
    _actions.erase(_actions.begin(), _actions.begin() + count);
    return count;
}


#endif // SERVER_PACKAGE




