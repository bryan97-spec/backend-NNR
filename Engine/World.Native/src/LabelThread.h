#pragma once
#include "ThreadBase.h"

class WorldLogicCore;

struct LabelPos {
    int tileIndex = -1;
    int size = 0;
};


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


