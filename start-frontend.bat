@echo off
chcp 65001 > nul
echo =============================================
echo   OrderHub Frontend Server Starting...
echo   Port: 3003
echo =============================================
echo.

cd /d "%~dp0frontend"

echo Starting frontend server...
echo Visit http://localhost:3003 in your browser
echo.
echo Press Ctrl+C to stop server
echo.

npm start

pause
