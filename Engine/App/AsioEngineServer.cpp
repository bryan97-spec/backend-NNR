#include "AsioEngineServer.h"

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
