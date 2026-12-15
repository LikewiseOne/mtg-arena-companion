@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Install the free Node.js 24 LTS Windows runtime from https://nodejs.org/ and run this again.
  pause
  exit /b 1
)
node scripts/windows-capture.mjs
if errorlevel 1 pause
