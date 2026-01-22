#include "AsioEngineServer.h"

#include <algorithm>
#include <charconv>
#include <chrono>
#include <cstring>
#include <iostream>
#include <thread>
#include <vector>

#include "WorldLogicCore.h"

IpcServer::IpcServer(asio::io_context& io, uint16_t port)
    : _acceptor(io, { asio::ip::tcp::v4(), port })
    , _socket(io)
{
}

void IpcServer::Accept()
{
    _acceptor.accept(_socket);
}

void IpcServer::ReadExact(void* data, size_t size)
{
    asio::read(_socket, asio::buffer(data, size));
}

void IpcServer::WriteExact(const void* data, size_t size)
{
    asio::write(_socket, asio::buffer(data, size));
}

namespace
{
bool TryParseInt(const char* text, int& value)
{
    if (!text)
    {
        return false;
    }

    int parsed = 0;
    const size_t length = std::strlen(text);
    auto result = std::from_chars(text, text + length, parsed);
    if (result.ec != std::errc() || result.ptr != text + length)
    {
        return false;
    }

    value = parsed;
    return true;
}

int ParseIntOrDefault(const char* text, int default_value)
{
    int value = default_value;
    if (TryParseInt(text, value))
    {
        return value;
    }

    return default_value;
}
} // namespace

int main(int argc, char* argv[])
{
    int port = ParseIntOrDefault(argc > 1 ? argv[1] : nullptr, 5000);
    int tick_hz = ParseIntOrDefault(argc > 2 ? argv[2] : nullptr, 60);
    int thread_count = ParseIntOrDefault(argc > 3 ? argv[3] : nullptr, 4);

    port = std::clamp(port, 1, 65535);
    tick_hz = std::max(1, tick_hz);
    thread_count = std::max(1, thread_count);

    std::cout
        << "Starting Asio engine server on port " << port
        << " (tick_hz=" << tick_hz
        << ", threads=" << thread_count
        << ").\n";

    WorldLogicCore world(
        /* width */ 80,
        /* height */ 40,
        /* player_count */ 5,
        /* initial_army_size */ 1000,
        /* army_grow */ 1,
        /* pixel_limit */ 10,
        /* defense_rate */ 50,
        /* defense_base */ 1,
        /* background_player */ 0,
        /* attack_repeat */ 1
    );

    world.InitPlayers({});
    world.StartWorld();

    asio::io_context io_context;
    auto work_guard = asio::make_work_guard(io_context);
    IpcServer server(io_context, static_cast<uint16_t>(port));

    std::vector<std::thread> io_threads;
    io_threads.reserve(static_cast<size_t>(thread_count));
    for (int i = 0; i < thread_count; ++i)
    {
        io_threads.emplace_back([&io_context]() { io_context.run(); });
    }

    std::thread accept_thread([&server, port]() {
        std::cout << "Waiting for IPC connection on port " << port << "...\n";
        server.Accept();
        std::cout << "IPC client connected.\n";

        while (true)
        {
            std::this_thread::sleep_for(std::chrono::seconds(1));
        }
    });

    accept_thread.join();
    for (auto& thread : io_threads)
    {
        thread.join();
    }

    return 0;
}
