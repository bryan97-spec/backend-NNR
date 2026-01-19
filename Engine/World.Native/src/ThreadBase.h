#pragma once
#include <atomic>
#include <thread>
class ThreadBase {
public:
    virtual ~ThreadBase() { stop(); }

    void start() {
        _running.store(true, std::memory_order_release);
        _thread = std::thread([this] { run(); });
    }

    void stop() {
        _running.store(false, std::memory_order_release);
        if (_thread.joinable())
            _thread.join();
    }

    bool isRunning() const {
        return _running.load(std::memory_order_acquire);
    }

protected:
    virtual void run() = 0;

    std::atomic<bool> _running{ false };
    std::thread _thread;
};
