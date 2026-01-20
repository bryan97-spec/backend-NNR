#include "Player.h"

// ========================================================
// CONSTRUCTORS
// ========================================================

Player::Player()
    : _id(-1),  // constructor initializer list: set -1 to member var _id when constructing
    _labelX(0),
    _labelY(0),
    _x(0),
    _y(0),
    _alive(true)
{
}

Player::Player(Id id, int startX, int startY)
    : _id(id), // constructor initializer list
    _labelX(startX),
    _labelY(startY),
    _x(startX),
    _y(startY),
    _alive(true)
{
}

// ========================================================
// GETTERS
// ========================================================

Player::Id Player::id() const { return _id; }
int Player::x() const { return _x; }
int Player::y() const { return _y; }
int Player::spawnX() const { return _labelX; }
int Player::spawnY() const { return _labelY; }
bool Player::alive() const { return _alive; }

// ========================================================
// ACTIONS
// ========================================================

void Player::setPlayerId(int id) {
    _id = id;
}

void Player::setPosition(int x, int y)
{
    _x = x;
    _y = y;
}

void Player::createLabel()
{
    _x = _labelX;
    _y = _labelY;
    _alive = true;
}

void Player::kill()
{
    _alive = false;
}
