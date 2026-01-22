extends Node

const CHUNK := 40
const WORLD_WIDTH := 2000
const WORLD_HEIGHT := 1000

const SIGNAL_URL: String = "wss://localhost:7267/signal"
const API_BASE_URL: String = "https://localhost:7267"

const INITIAL_PLAYER_COUNT: int = 150
const RENDER_INTERVAL: float = 0.04
const HASH_INTERVAL: float = 0.10
const ROOM_ID: int = 1
