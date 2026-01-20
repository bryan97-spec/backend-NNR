#pragma once
#include "ThreadBase.h"

class WorldLogicCore;

class TickThread : public ThreadBase {
public:
    TickThread(WorldLogicCore& core, int tick_milliseconds);

protected:
    void run() override;

private:
    WorldLogicCore& _core;
    int _tick_milliseconds;
};
