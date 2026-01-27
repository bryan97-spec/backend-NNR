cmake_minimum_required(VERSION 3.16)

project(Engine LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)
set(CMAKE_EXPORT_COMPILE_COMMANDS ON)


add_executable(engine_server
    App/AsioEngineServer.cpp
 "App/SocketMessage.h")

target_include_directories(engine_server PRIVATE
    ${CMAKE_CURRENT_SOURCE_DIR}/libs/asio-1.30.2/include
)

target_compile_definitions(engine_server PRIVATE
    ASIO_STANDALONE
)

find_package(Threads REQUIRED)

target_link_libraries(engine_server PRIVATE Threads::Threads)

set(WORLD_LOGIC_SOURCES
    World.Native/src/ActionManager.cpp
    World.Native/src/ArmyManager.cpp
    World.Native/src/BoundaryManager.cpp
    World.Native/src/LabelThread.cpp
    World.Native/src/SHA256.cpp
    World.Native/src/SharedState.cpp
    World.Native/src/TerritoryManager.cpp
    World.Native/src/TickThread.cpp
    World.Native/src/WorldLogicCore.cpp
    World.Native/src/Player.cpp
)

add_library(world_logic_core ${WORLD_LOGIC_SOURCES} "App/SocketMessage.h")
target_include_directories(world_logic_core PUBLIC
    ${CMAKE_CURRENT_SOURCE_DIR}/World.Native/src
)
target_link_libraries(world_logic_core PRIVATE Threads::Threads)

target_link_libraries(engine_server PRIVATE world_logic_core)

target_compile_definitions(world_logic_core PUBLIC
    SERVER_PACKAGE
)