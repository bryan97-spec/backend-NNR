#pragma once
#include <asio.hpp>

class IpcServer
{
public:
    explicit IpcServer(asio::io_context& io, uint16_t port);

    void Accept();
    void ReadExact(void* data, size_t size);
    void WriteExact(const void* data, size_t size);
    asio::ip::tcp::socket& Socket() { return _socket; }
    
private:
    asio::ip::tcp::acceptor _acceptor;
    asio::ip::tcp::socket _socket;
    std::mutex _write_mutex;
};
