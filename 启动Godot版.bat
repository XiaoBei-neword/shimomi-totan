@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ====================================================
echo   《霜见刀谭》Godot 4 工程启动器
echo ====================================================
set "GODOT_EXE="
for /f "delims=" %%i in ('where godot godot4 2^>nul') do if not defined GODOT_EXE set "GODOT_EXE=%%i"
if not defined GODOT_EXE (
  for /r "%LOCALAPPDATA%\Microsoft\WinGet\Packages" %%f in (Godot_v4*win64.exe) do if not defined GODOT_EXE set "GODOT_EXE=%%f"
)
if defined GODOT_EXE (
  echo 已检测到 Godot 4: %GODOT_EXE%
  echo 正在启动 godot_project ...
  start "" "%GODOT_EXE%" --path "%~dp0godot_project"
) else (
  echo 未检测到 Godot 4，可通过 winget install GodotEngine.GodotEngine 安装，
  echo 或直接双击 启动游戏.bat 运行全功能 WebGL 版。
  pause
)
