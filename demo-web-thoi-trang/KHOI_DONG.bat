@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo [LOI] Chua cai Node.js. Tai Node.js tai https://nodejs.org roi chay lai file nay.
  pause
  exit /b 1
)
start "Cuu Thien Shop - Server" cmd /k "node server.js"
timeout /t 2 /nobreak >nul
start "" "http://localhost:5500"
