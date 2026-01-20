#pragma once

class Player
{
public:
    using Id = int;

    Player();
    Player(Id id, int startX, int startY);

    // getters
    Id id() const;
    int x() const;
    int y() const;
    int spawnX() const;
    int spawnY() const;
    bool alive() const;

    // actions
    void setPosition(int x, int y);
    void createLabel();
    void kill();
    void setPlayerId(int id);
private:
    Id _id;

    int _labelX;
    int _labelY;

    int _x;
    int _y;

    bool _alive;
};
