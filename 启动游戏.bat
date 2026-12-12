@echo off
chcp 65001 >nul
title 霜见刀谭 - 启动器
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo [错误] 未检测到 Node.js，请先安装 Node.js 18+ 后重试。
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo [霜见刀谭] 首次启动，正在安装依赖库（PixiJS / 思源宋体 / Vite）...
  call npm install
)

if not exist "dist\index.html" (
  echo [霜见刀谭] 正在构建游戏资源包...
  call npm run build
)

echo [霜见刀谭] 正在启动游戏...
node launcher.mjs
pause
