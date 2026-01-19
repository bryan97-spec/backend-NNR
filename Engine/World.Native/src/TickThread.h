#pragma once
#include "ThreadBase.h"
#include <Datatypes/ReadOnlyWrapper.h>

class WorldLogicCore;

class TickThread : public ThreadBase {
public:
    TickThread(WorldLogicCore& core, int tick_milliseconds);

    //int GetTickId(AllowInTickThread allowInTickThread);

protected:
    void run() override;

private:
    WorldLogicCore& _core;
    int _tick_id;
    int _tick_milliseconds;
    int _increaseTickId();

};
