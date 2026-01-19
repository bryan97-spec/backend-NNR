#pragma once

#include "ThreadBase.h"

class WorldLogicCore;

class HashThread : public ThreadBase {
public:
    HashThread(WorldLogicCore& core, int tick_milliseconds);

protected:
    void run() override;

private:
    WorldLogicCore& _core;
    int _tick_milliseconds;
};
