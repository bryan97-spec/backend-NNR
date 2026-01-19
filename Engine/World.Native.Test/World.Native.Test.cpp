#include <iostream>
#include "test/RUN_GAME.h"
#include "test/WorldConstructor.h"


int main()
{
    std::cout << "Hello World!\n";

#ifdef SERVER_PACKAGE
    run_game_server();
#else
    run_game_client();
#endif // SERVER_PACKAGE


#ifdef RUN_WorldConstructor
    std::cout << "Hello World!\n";
    run_world_constructor();
#endif

}
