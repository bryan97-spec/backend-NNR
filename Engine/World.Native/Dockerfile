FROM python:3.10-slim

# Install build prerequisites
RUN apt-get update && apt-get install -y \
    git build-essential cmake python3 wget \
    && rm -rf /var/lib/apt/lists/*

# --- Install EMSDK ---
WORKDIR /opt
RUN git clone https://github.com/emscripten-core/emsdk.git
WORKDIR /opt/emsdk
RUN ./emsdk install latest && \
    ./emsdk activate latest

# Add Emscripten to environment
ENV EMSDK="/opt/emsdk"
ENV PATH="$EMSDK:/opt/emsdk/upstream/emscripten:/opt/emsdk/node/12.18.1_64bit/bin:$PATH"

# Install SCons
RUN pip install scons

# Copy project
WORKDIR /app
COPY . /app

# WORKDIR /app/godot-cpp
RUN scons platform=web threads_enabled=yes use_static_cpp=no target=template_debug

# RUN scons platform=web target=template_debug use_static_cpp=no
# RUN scons platform=web target=template_release use_static_cpp=no


WORKDIR /app
# Build for Web
# RUN scons platform=web target=template_debug use_static_cpp=no
# RUN scons platform=web target=template_release use_static_cpp=no


CMD ["tail", "-f", "/dev/null"]
