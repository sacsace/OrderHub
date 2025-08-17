@echo off
chcp 65001 > nul
echo =============================================
echo   Stopping OrderHub Servers...
echo =============================================
echo.

echo Looking for Node.js processes...

:: Stop processes using port 3002 (backend) and 3003 (frontend)
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :3002') do (
    echo Stopping backend server (port 3002)...
    taskkill /f /pid %%a 2>nul
)

for /f "tokens=5" %%a in ('netstat -aon ^| findstr :3003') do (
    echo Stopping frontend server (port 3003)...
    taskkill /f /pid %%a 2>nul
)

:: Close OrderHub related terminal windows
taskkill /f /fi "WINDOWTITLE eq OrderHub*" 2>nul

echo.
echo =============================================
echo   OrderHub servers stopped successfully.
echo =============================================
echo.

pause
