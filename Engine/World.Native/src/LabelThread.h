#pragma once
#include "ThreadBase.h"

class WorldLogicCore;

#ifdef SERVER_PACKAGE
class LabelThread : public ThreadBase {
public:
    LabelThread(WorldLogicCore& core, int tick_milliseconds);

protected:
    void run() override;

private:
    WorldLogicCore& _core;
    int _tick_milliseconds;
};
#endif // SERVER_PACKAGE


