#include "AsioEngineServer.h"

#include <algorithm>
#include <charconv>
#include <chrono>
#include <cstdlib>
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

std::optional<int> ExtractJsonInt(const std::string& payload, const std::string& key)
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
    if (value_pos == std::string::npos)
    {
        return std::nullopt;
    }

    const char* start = payload.c_str() + value_pos;
    char* end = nullptr;
    long value = std::strtol(start, &end, 10);
    if (end == start)
    {
        return std::nullopt;
    }

    return static_cast<int>(value);
}

std::optional<int> ExtractJsonIntAny(const std::string& payload, const std::vector<std::string>& keys)
{
    for (const auto& key : keys)
    {
        if (auto value = ExtractJsonInt(payload, key))
        {
            return value;
        }
    }

    return std::nullopt;
}

std::optional<std::string> ExtractJsonSection(
    const std::string& payload,
    const std::string& key,
    char open_token,
    char close_token
)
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

    auto start_pos = payload.find_first_not_of(" \t\r\n", colon_pos + 1);
    if (start_pos == std::string::npos || payload[start_pos] != open_token)
    {
        return std::nullopt;
    }

    int depth = 0;
    for (size_t i = start_pos; i < payload.size(); ++i)
    {
        const char current = payload[i];
        if (current == open_token)
        {
            ++depth;
        }
        else if (current == close_token)
        {
            --depth;
            if (depth == 0)
            {
                return payload.substr(start_pos, i - start_pos + 1);
            }
        }
    }

    return std::nullopt;
}

std::vector<int> ParseIntArray(const std::string& payload)
{
    std::vector<int> values;
    auto start = payload.find('[');
    if (start == std::string::npos)
    {
        return values;
    }

    size_t i = start + 1;
    while (i < payload.size())
    {
        i = payload.find_first_not_of(" \t\r\n,", i);
        if (i == std::string::npos || payload[i] == ']')
        {
            break;
        }

        const char* begin = payload.c_str() + i;
        char* end = nullptr;
        long value = std::strtol(begin, &end, 10);
        if (end == begin)
        {
            break;
        }

        values.push_back(static_cast<int>(value));
        i = static_cast<size_t>(end - payload.c_str());
    }

    return values;
}

std::vector<uint8_t> ParseUint8Array(const std::string& payload)
{
    std::vector<uint8_t> values;
    for (int value : ParseIntArray(payload))
    {
        if (value < 0)
        {
            values.push_back(0);
        }
        else if (value > 255)
        {
            values.push_back(255);
        }
        else
        {
            values.push_back(static_cast<uint8_t>(value));
        }
    }

    return values;
}

std::vector<std::string> SplitJsonArrayObjects(const std::string& payload)
{
    std::vector<std::string> objects;
    auto start = payload.find('[');
    if (start == std::string::npos)
    {
        return objects;
    }

    int depth = 0;
    size_t object_start = std::string::npos;
    for (size_t i = start + 1; i < payload.size(); ++i)
    {
        const char current = payload[i];
        if (current == '{')
        {
            if (depth == 0)
            {
                object_start = i;
            }
            ++depth;
        }
        else if (current == '}')
        {
            --depth;
            if (depth == 0 && object_start != std::string::npos)
            {
                objects.emplace_back(payload.substr(object_start, i - object_start + 1));
                object_start = std::string::npos;
            }
        }
    }

    return objects;
}

std::vector<Player> ParsePlayers(const std::string& payload)
{
    std::vector<Player> players;
    const auto array_section = ExtractJsonSection(payload, "players", '[', ']');
    if (!array_section)
    {
        return players;
    }

    for (const auto& object_payload : SplitJsonArrayObjects(*array_section))
    {
        const int id = ExtractJsonIntAny(object_payload, { "id", "playerId" }).value_or(0);
        const int start_x = ExtractJsonIntAny(object_payload, { "startX", "x" }).value_or(0);
        const int start_y = ExtractJsonIntAny(object_payload, { "startY", "y" }).value_or(0);
        players.emplace_back(id, start_x, start_y);
    }

    return players;
}

std::vector<PlayerAction> ParsePlayerActions(const std::string& payload)
{
    std::vector<PlayerAction> actions;
    const auto array_section = ExtractJsonSection(payload, "actions", '[', ']');
    if (!array_section)
    {
        return actions;
    }

    for (const auto& object_payload : SplitJsonArrayObjects(*array_section))
    {
        PlayerAction action{};
        action.from_player =
            ExtractJsonIntAny(object_payload, { "from_player", "fromPlayer", "from" }).value_or(0);
        action.to_player =
            ExtractJsonIntAny(object_payload, { "to_player", "toPlayer", "to" }).value_or(0);
        action.amount = ExtractJsonIntAny(object_payload, { "amount" }).value_or(0);
        action.action_type =
            ExtractJsonIntAny(object_payload, { "action_type", "actionType", "type" }).value_or(0);
        action.tick = ExtractJsonIntAny(object_payload, { "tick" }).value_or(0);

        if (auto from_section = ExtractJsonSection(object_payload, "from", '{', '}'))
        {
            action.From.x = ExtractJsonIntAny(*from_section, { "x" }).value_or(0);
            action.From.y = ExtractJsonIntAny(*from_section, { "y" }).value_or(0);
        }
        else
        {
            action.From.x = ExtractJsonIntAny(object_payload, { "from_x", "fromX" }).value_or(0);
            action.From.y = ExtractJsonIntAny(object_payload, { "from_y", "fromY" }).value_or(0);
        }

        if (auto to_section = ExtractJsonSection(object_payload, "to", '{', '}'))
        {
            action.To.x = ExtractJsonIntAny(*to_section, { "x" }).value_or(0);
            action.To.y = ExtractJsonIntAny(*to_section, { "y" }).value_or(0);
        }
        else
        {
            action.To.x = ExtractJsonIntAny(object_payload, { "to_x", "toX" }).value_or(0);
            action.To.y = ExtractJsonIntAny(object_payload, { "to_y", "toY" }).value_or(0);
        }

        actions.push_back(action);
    }

    return actions;
}

std::string BuildResponse(const std::string& request_id, int type, const std::string& payload_fields)
{
    std::ostringstream output;
    output << "{\"type\":" << type;
    if (!request_id.empty())
    {
        output << ",\"requestId\":\"" << request_id << "\"";
    }
    if (!payload_fields.empty())
    {
        output << "," << payload_fields;
    }
    output << "}";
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

std::optional<int> MapTypeStringToMessage(const std::string& type)
{
    if (type == "input")
    {
        return WorldMessages::TICK_INPUT;
    }
    if (type == "enter_world")
    {
        return WorldMessages::ENTER_WORLD;
    }
    if (type == "get_world_state")
    {
        return WorldMessages::GET_WORLD_STATE;
    }
    if (type == "start_world")
    {
        return WorldMessages::START_WORLD;
    }
    if (type == "stop_world")
    {
        return WorldMessages::STOP_WORLD;
    }
    if (type == "init_players")
    {
        return WorldMessages::INIT_PLAYERS;
    }
    if (type == "get_game_state")
    {
        return WorldMessages::GET_GAME_STATE;
    }
    if (type == "get_neighbours")
    {
        return WorldMessages::GET_NEIGHBOURS;
    }
    if (type == "get_owner")
    {
        return WorldMessages::GET_OWNER;
    }
    if (type == "consume_boundary_player_actions")
    {
        return WorldMessages::CONSUME_BOUNDARY_PLAYER_ACTIONS;
    }
    if (type == "add_actions")
    {
        return WorldMessages::ADD_ACTIONS;
    }
    if (type == "get_label_pos_snapshot")
    {
        return WorldMessages::GET_LABEL_POS_SNAPSHOT;
    }
    if (type == "get_territories_snapshot")
    {
        return WorldMessages::GET_TERRITORIES_SNAPSHOT;
    }
    if (type == "get_armies_available_snapshot")
    {
        return WorldMessages::GET_ARMIES_AVAILABLE_SNAPSHOT;
    }
    if (type == "get_defeated")
    {
        return WorldMessages::GET_DEFEATED;
    }
    if (type == "get_world_snapshot")
    {
        return WorldMessages::GET_WORLD_SNAPSHOT;
    }

    return std::nullopt;
}

template <typename T>
void AppendNumberArray(std::ostringstream& output, const std::vector<T>& values)
{
    output << "[";
    for (size_t i = 0; i < values.size(); ++i)
    {
        if (i > 0)
        {
            output << ",";
        }
        output << static_cast<int>(values[i]);
    }
    output << "]";
}

void AppendPlayerActions(std::ostringstream& output, const std::vector<PlayerAction>& actions)
{
    output << "[";
    for (size_t i = 0; i < actions.size(); ++i)
    {
        if (i > 0)
        {
            output << ",";
        }
        const auto& action = actions[i];
        output << "{"
               << "\"from_player\":" << action.from_player
               << ",\"to_player\":" << action.to_player
               << ",\"amount\":" << action.amount
               << ",\"action_type\":" << action.action_type
               << ",\"tick\":" << action.tick
               << ",\"from\":{\"x\":" << action.From.x << ",\"y\":" << action.From.y << "}"
               << ",\"to\":{\"x\":" << action.To.x << ",\"y\":" << action.To.y << "}"
               << "}";
    }
    output << "]";
}

void AppendLabelPositions(std::ostringstream& output, const std::vector<LabelPos>& positions)
{
    output << "[";
    for (size_t i = 0; i < positions.size(); ++i)
    {
        if (i > 0)
        {
            output << ",";
        }
        output << "{\"tileIndex\":" << positions[i].tileIndex
               << ",\"size\":" << positions[i].size << "}";
    }
    output << "]";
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

    world.InitPlayers({});   // this sets world state as "InitPlayers"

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
            std::optional<int> message_type = ExtractJsonInt(line, "type");
            if (!message_type && type)
            {
                message_type = MapTypeStringToMessage(*type);
            }

            if (!message_type)
            {
                std::cout << "Received IPC message with unknown type.\n";
                continue;
            }

            std::ostringstream payload_fields;
            switch (static_cast<WorldMessages>(*message_type))
            {
            case WorldMessages::TICK_INPUT:
            {
                const auto user_id = ExtractJsonString(line, "userId");
                std::cout << "Received input message";
                if (user_id)
                {
                    std::cout << " from user " << *user_id;
                }
                std::cout << ".\n";
                payload_fields << "\"ok\":true";
                break;
            }
            case WorldMessages::ENTER_WORLD:
            {
                const auto user_id = ExtractJsonString(line, "userId");
                std::cout << "Received enter_world request";
                if (user_id)
                {
                    std::cout << " from user " << *user_id;
                }
                std::cout << ".\n";
                payload_fields << "\"ok\":true";
                break;
            }
            case WorldMessages::GET_WORLD_STATE:
            {
                const auto state = world.GetGameState();
                payload_fields << "\"state\":" << static_cast<int>(state);
                break;
            }
            case WorldMessages::START_WORLD:
            {
                const auto state = world.StartWorld();
                payload_fields << "\"state\":" << static_cast<int>(state);
                break;
            }
            case WorldMessages::STOP_WORLD:
            {
                world.StopWorld();
                payload_fields << "\"ok\":true";
                break;
            }
            case WorldMessages::INIT_PLAYERS:
            {
                auto players = ParsePlayers(line);
                world.InitPlayers(players);
                payload_fields << "\"ok\":true,\"count\":" << players.size();
                break;
            }
            case WorldMessages::GET_GAME_STATE:
            {
                const auto state = world.GetGameState();
                payload_fields << "\"state\":" << static_cast<int>(state);
                break;
            }
            case WorldMessages::GET_NEIGHBOURS:
            {
                const auto player_no = ExtractJsonInt(line, "playerNo").value_or(0);
                auto neighbours = world.GetNeighbours(static_cast<uint8_t>(player_no));
                payload_fields << "\"neighbours\":";
                AppendNumberArray(payload_fields, neighbours);
                break;
            }
            case WorldMessages::GET_OWNER:
            {
                const auto x = ExtractJsonInt(line, "x").value_or(0);
                const auto y = ExtractJsonInt(line, "y").value_or(0);
                const auto owner = world.GetOwner(x, y);
                payload_fields << "\"owner\":" << owner;
                break;
            }
            case WorldMessages::CONSUME_BOUNDARY_PLAYER_ACTIONS:
            {
                auto actions = world.ConsumeBoundaryPlayerActions();
                payload_fields << "\"actions\":";
                AppendPlayerActions(payload_fields, actions);
                break;
            }
            case WorldMessages::ADD_ACTIONS:
            {
                auto actions = ParsePlayerActions(line);
                world.AddActions(actions);
                payload_fields << "\"ok\":true,\"count\":" << actions.size();
                break;
            }
            case WorldMessages::GET_LABEL_POS_SNAPSHOT:
            {
                auto label_positions = world.GetLabelPosSnapshotCopy();
                payload_fields << "\"positions\":";
                AppendLabelPositions(payload_fields, label_positions);
                break;
            }
            case WorldMessages::GET_TERRITORIES_SNAPSHOT:
            {
                auto territories = world.GetTerritoriesSnapshotCopy();
                payload_fields << "\"territories\":";
                AppendNumberArray(payload_fields, territories);
                break;
            }
            case WorldMessages::GET_ARMIES_AVAILABLE_SNAPSHOT:
            {
                auto armies = world.GetArmiesAvailableSnapshotCopy();
                payload_fields << "\"armies\":";
                AppendNumberArray(payload_fields, armies);
                break;
            }
            case WorldMessages::GET_DEFEATED:
            {
                auto defeated = world.GetDefeated();
                payload_fields << "\"defeated\":";
                AppendNumberArray(payload_fields, defeated);
                break;
            }
            case WorldMessages::GET_WORLD_SNAPSHOT:
            {
                auto snapshot = world.GetWorldSnapshotCopy();
                payload_fields << "\"world\":";
                AppendNumberArray(payload_fields, snapshot);
                break;
            }
            default:
                std::cout << "Received IPC message of type " << *message_type << ".\n";
                payload_fields << "\"ok\":true";
                break;
            }

            if (request_id)
            {
                const std::string response =
                    BuildResponse(*request_id, *message_type, payload_fields.str());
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
