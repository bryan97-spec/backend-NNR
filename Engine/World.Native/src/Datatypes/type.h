#pragma once

#include <vector>
#include <optional>
#include <atomic>
#include <unordered_set>
#include <unordered_map>
#include <deque>
#include <cstdint>

#include <Datatypes/ReadOnlyWrapper.h>

namespace datatypes {
    // ===============================
    // Fundamental strong typedefs
    // ===============================

    using Pixel = std::int32_t;     // explicit signed type
    using ArmyAmount = std::int32_t;
    using TerritorySize = std::int32_t;

    using PlayerId = std::uint16_t;    // NOT uint8_t (logic ID)
    using BoundaryKey = std::uint16_t;
    using AxisPos = std::uint16_t;
    using ActionType = std::uint8_t;
    using LabelSize = std::uint8_t;

    static constexpr Pixel InvalidPixel = -1;


    using AllowInTickThread = TickThreadToken const&;
    using AllowInLabelThread = LabelThreadToken const&;


    enum class GameEndReason : std::uint8_t
    {
        Unknown = 0,
        Conquest,
        AllOpponentsDefeated,
        Timeout,
        Surrender,
        ServerShutdown
    };


    class Player
    {
    public:
        Player() {
            _id = -1;
            _x = 0;
            _y = 0;
            _alive = true;
        }
        Player(PlayerId id, AxisPos startX, AxisPos startY) {
            _id = id;
            _x = startX;
            _y = startY;
            _alive = true;
        }

        // getters
        PlayerId id() const { return _id; }
        AxisPos x() const { return _x; }
        AxisPos y() const { return _y; }
        int spawnX() const;
        int spawnY() const;
        bool alive() const { return _alive; }

        // actions
        void setPosition(AxisPos x, AxisPos y) {
            _x = x;
            _y = y;
        }

        void kill(AllowInTickThread allowInTickThread, int lastTick) {
            if (!_alive)
            {
                return;
            }

            _alive = false;
            _lastTick = lastTick;
        }

        void setPlayerId(PlayerId id) {
            _id = id;
        }
    private:
        PlayerId _id;

        int _x;
        int _y;

        bool _alive = true;
        int _lastTick = -1;
    };

    // ===============================
    // Core geometry
    // ===============================

    struct Position
    {
        AxisPos x = 0;
        AxisPos y = 0;
    };

    // ===============================
    // Player actions
    // ===============================

    struct PlayerAction
    {
        PlayerId    from_player = 0;
        PlayerId    to_player = 0;
        ArmyAmount amount = 0;
        ActionType action_type = 0;
        std::uint32_t tick = 0;

        Position From;
        Position To;
    };

    struct TickBoundaryActions
    {
        std::uint32_t tick_id = 0;
        std::vector<PlayerAction> boundary_actions;
    };

    // ===============================
    // Label placement
    // ===============================

    struct NamePlacement
    {
        Pixel     tileIndex = InvalidPixel;
        LabelSize size = 0;
        AxisPos   nameX = 0;
        AxisPos   nameY = 0;
    };

    struct LabelPos
    {
        Pixel     tileIndex = InvalidPixel;
        LabelSize size = 0;
    };

    // ===============================
    // Game state
    // ===============================

    enum class GameState : std::uint8_t
    {
        Invalid = 0,
        Initializing,
        Lobby,
        Starting,
        Running,
        Paused,
        Ending,
        Finished,
        ShuttingDown
    };


    // ===============================
    // Shared data containers
    // ===============================

    using WorldData = std::vector<PlayerId>;         // owner per cell
    using ArmyData = std::vector<ArmyAmount>;       // armies per player
    using TerritoryData = std::vector<TerritorySize>;    // territories per player

    using BoundaryKeySet = std::unordered_set<BoundaryKey>;
    using ActionData = std::vector<PlayerAction>;
    using LabelPosData = std::vector<LabelPos>;

    using TickBoundaryActionData =
        std::deque<TickBoundaryActions>;

    using BoundaryData =
        std::unordered_map<BoundaryKey, std::unordered_set<Pixel>>;

    using PlayerBoundaryMap =
        std::unordered_map<PlayerId, std::vector<Pixel>>;

    using PlayersData = std::vector<Player>;


    


} // namespace datatypes
