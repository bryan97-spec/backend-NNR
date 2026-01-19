#pragma once
#define ASIO_STANDALONE
#include <asio.hpp>

class IpcServer
{
public:
    explicit IpcServer(asio::io_context& io, uint16_t port);

    void Accept();
    void ReadExact(void* data, size_t size);
    void WriteExact(const void* data, size_t size);

private:
    asio::ip::tcp::acceptor _acceptor;
    asio::ip::tcp::socket _socket;
};
