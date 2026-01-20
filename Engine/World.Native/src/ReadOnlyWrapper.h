#pragma once
#include <memory>
#include "TickThread.h"

template<typename T>
class ThreadReadOnly {
public:
    explicit ThreadReadOnly(std::shared_ptr<const T> ptr)
        : _ptr(std::move(ptr)) {
    }

    const T& get() const { return *_ptr; }
    const T* operator->() const { return _ptr.get(); }
    explicit operator bool() const { return (bool)_ptr; }

private:
    std::shared_ptr<const T> _ptr;
};

class TickThreadToken {
private:
    TickThreadToken() = default;
    friend class TickThread;    // Allow TickThread class to have token
};
using AllowInTickThread = TickThreadToken const&;

class LabelThreadToken {
private:
    LabelThreadToken() = default;
    friend class LabelThread;    // Allow TickThread class to have token
};

using AllowInLabelThread = LabelThreadToken const&;
