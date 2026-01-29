extends Node

const CHUNK := 40
const WORLD_WIDTH := 2000
const WORLD_HEIGHT := 1000

const SIGNAL_URL: String = "ws://192.168.135.47:3000/ws"
const API_BASE_URL: String = "http://192.168.135.47:3000"

const INITIAL_PLAYER_COUNT: int = 150
const RENDER_INTERVAL: float = 0.04
const HASH_INTERVAL: float = 0.10
const ROOM_ID: int = 1
