FROM ubuntu:24.04

ENV QT_VERSION=6.10.0
ENV QT_ARCH=gcc_64
ENV QT_INSTALL_DIR=/opt/Qt
ENV CMAKE_PREFIX_PATH=$QT_INSTALL_DIR/$QT_VERSION/$QT_ARCH/lib/cmake
ENV QT_QPA_PLATFORM_PLUGIN_PATH=$QT_INSTALL_DIR/$QT_VERSION/$QT_ARCH/plugins/platforms
ENV LD_LIBRARY_PATH=$QT_INSTALL_DIR/$QT_VERSION/$QT_ARCH/lib:$LD_LIBRARY_PATH

RUN apt-get update && apt-get install -y \
    build-essential cmake git ninja-build pkg-config \
    python3 python3-pip python3-venv wget xz-utils \
    libglib2.0-0 libpcre2-8-0 \
    libxkbcommon0 libdbus-1-3 \
    libxcb-icccm4 libxcb-image0 libxcb-keysyms1 libxcb-render-util0 libxcb-shm0 libxcb-sync1 libxcb-xfixes0 libxcb-xkb1 libxkbcommon-x11-0 libxcb-cursor0 libxcb-shape0 \
    libboost-dev libssl-dev zlib1g-dev libgl1-mesa-dev \
    libtorrent-rasterbar-dev && \
    apt-get clean && rm -rf /var/lib/apt/lists/*

RUN python3 -m venv /opt/venv && \
    /opt/venv/bin/pip install --upgrade pip aqtinstall

RUN /opt/venv/bin/aqt install-qt --outputdir $QT_INSTALL_DIR linux desktop $QT_VERSION linux_gcc_64 && \
    rm -rf /opt/venv /tmp/*

WORKDIR /app