@echo off
chcp 65001 > nul
echo =============================================
echo   Installing OrderHub Dependencies...
echo =============================================
echo.

echo Installing backend dependencies...
cd /d "%~dp0backend"
npm install
if %errorlevel% neq 0 (
    echo Backend dependency installation failed!
    pause
    exit /b 1
)

echo.
echo Installing frontend dependencies...
cd /d "%~dp0frontend"
npm install --legacy-peer-deps
if %errorlevel% neq 0 (
    echo Frontend dependency installation failed!
    pause
    exit /b 1
)

cd /d "%~dp0"

echo.
echo =============================================
echo   Dependencies installed successfully!
echo   
echo   Now run start-all.bat to start the servers.
echo =============================================
echo.

pause
