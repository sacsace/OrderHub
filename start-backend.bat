@echo off
chcp 65001 > nul
echo =============================================
echo   OrderHub Backend Server Starting...
echo   Port: 3003
echo =============================================
echo.

cd /d "%~dp0backend"
if not exist ".env" (
    echo .env file not found. Copying env.example...
    copy env.example .env
    echo .env file created.
    echo.
)

echo Starting backend server...
echo Visit http://localhost:3003/api in your browser
echo.
echo Press Ctrl+C to stop server
echo.

npm run dev

pause
