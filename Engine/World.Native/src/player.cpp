#include "Player.h"
#include <Datatypes/ReadOnlyWrapper.h>

// ========================================================
// CONSTRUCTORS
// ========================================================

Player::Player()
    : _id(-1),  // constructor initializer list: set -1 to member var _id when constructing
    _x(0),
    _y(0),
    _alive(true)
{
}

Player::Player(PlayerId id, AxisPos startX, AxisPos startY)
    : _id(id), // constructor initializer list
    _x(startX),
    _y(startY),
    _alive(true)
{
}

// ========================================================
// GETTERS
// ========================================================

PlayerId Player::id() const { return _id; }
AxisPos Player::x() const { return _x; }
AxisPos Player::y() const { return _y; }
bool Player::alive() const { return _alive; }

// ========================================================
// ACTIONS
// ========================================================

void Player::setPlayerId(PlayerId id) {
    _id = id;
}

void Player::setPosition(AxisPos x, AxisPos y)
{
    _x = x;
    _y = y;
}


void Player::kill(AllowInTickThread, int lastTick)
{
    if (!_alive)
    {
        return;
    }

    _alive = false;
    _lastTick = lastTick;
}