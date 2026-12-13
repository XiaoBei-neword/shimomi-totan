@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if %errorlevel%==0 (
  node "%~dp0launcher-godot.mjs" %*
  exit /b %errorlevel%
)

echo ====================================================
echo   Godot 4 Launcher (Fallback without Node.js)
echo ====================================================
set "GODOT_EXE="
for /r "%LOCALAPPDATA%\Microsoft\WinGet\Packages" %%f in (Godot_v4*win64.exe) do (
  echo %%~nxf | findstr /i "console" >nul
  if errorlevel 1 if not defined GODOT_EXE set "GODOT_EXE=%%f"
)
if not defined GODOT_EXE (
  for /f "delims=" %%i in ('where godot4 godot 2^>nul') do if not defined GODOT_EXE set "GODOT_EXE=%%i"
)
if not defined GODOT_EXE (
  echo Godot 4 not found. Install via: winget install GodotEngine.GodotEngine
  pause
  exit /b 1
)
pushd "%~dp0godot_project"
"%GODOT_EXE%" --rendering-driver opengl3_angle
set "ERR=%errorlevel%"
popd
if not "%ERR%"=="0" (
  echo Godot 4 exited with error code %ERR%.
  pause
)
endlocal
