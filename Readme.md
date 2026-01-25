# Prerequisites

sudo apt update
sudo apt install -y \
  git build-essential cmake python3 python3-pip wget ca-certificates \
  && sudo rm -rf /var/lib/apt/lists/*

sudo mkdir -p /opt
sudo chown -R "$USER:$USER" /opt

cd /opt
git clone https://github.com/emscripten-core/emsdk.git
cd /opt/emsdk

./emsdk install latest
./emsdk activate latest

sudo apt install scons

##### need to run this before build
source /opt/emsdk/emsdk_env.sh   



# Gateway

## Requirements
- Nodejs v12.18, or higher

## Database schema sync
To update the database schema to match the Sequelize models, run:
```sh
SEQUELIZE_SYNC_ALTER=true npm run sync-db
```
You can also enable sync on startup by setting `SEQUELIZE_SYNC_ALTER=true` (and optionally `SEQUELIZE_SYNC_FORCE=true`) in the environment.



# AsioEngineServer

## Requirements
- CMake 3.16+
- C++17 compiler
- pthreads (via CMake `Threads`)
- OpenSSL (system install or vendored under `libs/openssl`)
- Node.js (for integration tests)

## Build
```sh
cmake -S . -B build
cmake -S . -B build -DCMAKE_BUILD_TYPE=Debug // essential for debugging
cmake --build build
```

## Test
```sh
ctest --test-dir build
```

The `config_integration` test starts a mock HTTPS config server with the TLS
certificates in `tests/certs`, so ensure Node.js is available.

## OpenSSL bundling
If you cannot rely on a system OpenSSL install, place the headers and libraries
under `libs/openssl`:

```
libs/openssl/
  include/
  lib/        (or lib64/)
```

cd libs/openssl

./config \
  no-shared \
  no-tests \
  --prefix=$PWD/../openssl \
  -fPIC

make clean
make -j$(nproc)
make install

## Run (deploy)
```sh
./build/asio_engine_server [port] [tick_hz] [threads]
```

Example:
```sh
./build/asio_engine_server 4000 60 4
```
