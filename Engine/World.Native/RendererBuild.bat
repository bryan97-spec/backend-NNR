@echo off
set IMAGE_NAME=renderer_builder

echo === Building Docker image ===
docker build -t %IMAGE_NAME% .

IF ERRORLEVEL 1 (
    echo Build failed!
    exit /b 1
)

echo === Creating temporary container ===
FOR /F %%i IN ('docker create %IMAGE_NAME%') DO SET CID=%%i

echo Container ID: %CID%

echo === Removing old Renderer folder ===
IF EXIST Renderer (
    rmdir /s /q Renderer
)

echo === Copying /app/Renderer from container to host ===
docker cp %CID%:/app/Renderer ./Renderer

IF ERRORLEVEL 1 (
    echo Copy failed!
    docker rm %CID%
    exit /b 1
)

@REM echo === Cleaning up container ===
@REM docker rm %CID% >nul

echo === Done! Output is in ./Renderer ===
