#include "AsioEngineServer.h"

#include <algorithm>
#include <charconv>
#include <chrono>
#include <cstring>
#include <iostream>
#include <optional>
#include <sstream>
#include <thread>
#include <vector>

#include "WorldLogicCore.h"
#include "SocketMessage.h"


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
std::string Trim(const std::string& value)
{
    const auto begin = value.find_first_not_of(" \t\r\n");
    if (begin == std::string::npos)
    {
        return {};
    }

    const auto end = value.find_last_not_of(" \t\r\n");
    return value.substr(begin, end - begin + 1);
}

std::optional<std::string> ExtractJsonString(const std::string& payload, const std::string& key)
{
    const std::string token = "\"" + key + "\"";
    const auto key_pos = payload.find(token);
    if (key_pos == std::string::npos)
    {
        return std::nullopt;
    }

    auto colon_pos = payload.find(':', key_pos + token.size());
    if (colon_pos == std::string::npos)
    {
        return std::nullopt;
    }

    auto value_pos = payload.find_first_not_of(" \t\r\n", colon_pos + 1);
    if (value_pos == std::string::npos || payload[value_pos] != '"')
    {
        return std::nullopt;
    }

    ++value_pos;
    std::string result;
    result.reserve(32);

    for (size_t i = value_pos; i < payload.size(); ++i)
    {
        const char current = payload[i];
        if (current == '\\' && i + 1 < payload.size())
        {
            result.push_back(payload[i + 1]);
            ++i;
            continue;
        }

        if (current == '"')
        {
            return result;
        }

        result.push_back(current);
    }

    return std::nullopt;
}

std::string BuildResponse(const std::string& request_id, const std::string& type)
{
    std::ostringstream output;
    output << "{\"type\":\"" << type << "\",\"requestId\":\"" << request_id << "\"}";
    return output.str();
}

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

    std::thread accept_thread([&server, &world, port]() {
        std::cout << "Waiting for IPC connection on port " << port << "...\n";
        server.Accept();
        std::cout << "IPC client connected.\n";

        asio::streambuf buffer;
        asio::error_code error;
        while (true)
        {
            const size_t bytes = asio::read_until(server.Socket(), buffer, '\n', error);
            if (error)
            {
                std::cout << "IPC client disconnected: " << error.message() << "\n";
                break;
            }
            (void)bytes;

            std::istream stream(&buffer);
            std::string line;
            std::getline(stream, line);
            line = Trim(line);
            if (line.empty())
            {
                continue;
            }

            const auto type = ExtractJsonString(line, "type");
            const auto request_id = ExtractJsonString(line, "requestId");
            if (type)
            {
                if (*type == "input")
                {
                    const auto user_id = ExtractJsonString(line, "userId");
                    std::cout << "Received input message";
                    if (user_id)
                    {
                        std::cout << " from user " << *user_id;
                    }
                    std::cout << ".\n";
                    (void)world;
                }
                else if (*type == "enter_world")
                {
                    const auto user_id = ExtractJsonString(line, "userId");
                    std::cout << "Received enter_world request";
                    if (user_id)
                    {
                        std::cout << " from user " << *user_id;
                    }
                    std::cout << ".\n";
                }
                else
                {
                    std::cout << "Received IPC message of type " << *type << ".\n";
                }
            }

            if (request_id)
            {
                const std::string response =
                    BuildResponse(*request_id, type && *type == "enter_world" ? "enter_world_ok" : "ack");
                server.WriteExact(response.c_str(), response.size());
                server.WriteExact("\n", 1);
            }
        }
    });

    accept_thread.join();
    for (auto& thread : io_threads)
    {
        thread.join();
    }

    return 0;
}
