### Personal dev environment notes:
Development was done on a Windows machine using a Docker container
to isolate the dev dependencies to make cleanup easier. Code is
managed on the Windows host then builds/testing happen from the
container. This setup requires [Docker Desktop](https://www.docker.com/products/docker-desktop/)
for the container and [VcXsrv Windows X Server](https://sourceforge.net/projects/vcxsrv/)
to test the Linux-based GUI app from the Windows host.

#### Initial container setup (one-time)
To set the container up for the first time, run:
```
# Create the initial container ("qbittorrent-builder")
docker build -t qbittorrent-builder -f .docker/Dockerfile .
```

#### Building/testing changes (ongoing)
Updated info:
- `docker compose up -d` and then `docker compose exec builder bash` will get to the shell
- Or skip the shell and run commands from the host.
  - Build: `docker compose exec builder ninja`
  - Test: `docker compose exec builder ./qbittorrent`

<details>
  <summary><i>Original manual Docker steps...</i></summary>

  Run the container, configure/compile the code, and run the executable.
  The first build will take a while (ex. maybe an hour) but subsequent
  builds will be much quicker. The X server must be started on the host
  (display 0) before running the executable. The steps below will leave
  you in the container when finished (where you can simply rebuild/rerun
  to test additional changes or exit out of the container if you're finished).
  ```
  # Start/run the container (note: run with PowerShell)
  cd "%UserProfile%\Source\Repos\qBittorrent"
  $HostIP = "192.168.1.143"
  docker run -it --rm --name qbittorrent_dev_env `
    -e DISPLAY="${HostIP}:0" `
    -v /tmp/.X11-unix:/tmp/.X11-unix `
    -v ${PWD}:/app/source `
    qbittorrent-builder bash
  
  # Use a build directory under the mounted volume so it's persisted on the host (outside the container)
  mkdir -p /app/source/build
  cd /app/source/build
  
  # Configure
  cmake /app/source -G "Ninja" -DCMAKE_BUILD_TYPE=Release -DBUILD_GUI=ON
  
  # Compile
  ninja
  
  # Run (compiled file is at /app/source/build/qbittorrent)
  ./qbittorrent
  ```
</details>


#### Final cleanup
Stop/remove the container when you no longer need it:
```
docker stop qbittorrent_dev_env
docker rm qbittorrent_dev_env
docker rmi qbittorrent-builder
```
