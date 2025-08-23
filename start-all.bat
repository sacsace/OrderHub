@echo off
chcp 65001 > nul
echo =============================================
echo   OrderHub System Starting...
echo   Backend: http://localhost:3003
echo   Frontend: http://localhost:3004
echo =============================================
echo.

echo Checking .env file...
cd /d "%~dp0backend"
if not exist ".env" (
    echo .env file not found. Copying env.example...
    copy env.example .env
    echo .env file created.
    echo.
)

cd /d "%~dp0"

echo Starting backend server in background...
start "OrderHub Backend" cmd /c "cd /d "%~dp0backend" && npm run dev"

timeout /t 3 /nobreak > nul

echo Starting frontend server...
start "OrderHub Frontend" cmd /c "cd /d "%~dp0frontend" && npm start"

timeout /t 2 /nobreak > nul

echo.
echo =============================================
echo   OrderHub System Started Successfully!
echo.
echo   Frontend: http://localhost:3004
echo   Backend API: http://localhost:3003/api
echo.
echo   Press Ctrl+C in each terminal to stop servers
echo =============================================
echo.

pause
