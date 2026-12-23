@echo off
setlocal

cd /d "%~dp0"

echo Floorplan app startup
echo Project: %CD%
echo.

if not exist "package.json" (
  echo package.json was not found. Run this file from the project root.
  pause
  exit /b 1
)

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Install Node.js 20.19 or later, or 22.12 or later.
  pause
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo npm was not found. Check your Node.js installation.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo node_modules was not found. Installing dependencies...
  call npm install
  if errorlevel 1 (
    echo npm install failed.
    pause
    exit /b 1
  )
  echo.
)

echo Starting the development server.
echo Close it with Ctrl+C in this window.
echo.
call npm run dev -- --open

echo.
echo Development server stopped.
pause
