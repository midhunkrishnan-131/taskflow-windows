@echo off
cd /d "%~dp0"
title Building Taskflow Windows Desktop App
echo ============================================
echo   Taskflow Windows Desktop App Builder
echo ============================================
echo.
where node >nul 2>nul
if %errorlevel% neq 0 (
  echo [ERROR] Node.js is not installed. Download Node.js LTS from https://nodejs.org/
  pause
  exit /b 1
)
echo [1/2] Installing dependencies...
call npm install
if %errorlevel% neq 0 (
  echo [ERROR] npm install failed.
  pause
  exit /b 1
)
echo.
echo [2/2] Building Windows Installer (.exe) and Portable (.exe)...
call npm run build:win
if %errorlevel% neq 0 (
  echo [ERROR] Build failed.
  pause
  exit /b 1
)
echo.
echo Build complete! Opening dist folder...
explorer dist
pause
