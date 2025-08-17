@echo off
chcp 65001 > nul
echo.
echo =========================================================
echo   ___          _           _   _       _     
echo  / _ \ _ __ __^| ^| ___ _ __^| ^| ^| ^|_   ^|^| ^|__  
echo ^| ^| ^| ^| '__/ _` ^|/ _ \ '__^| ^| ^| ^| ^| ^| ^|^| '_ \ 
echo ^| ^|_^| ^| ^| ^| (_^| ^|  __/ ^|  ^| ^|_^| ^| ^|_^| ^|^| ^|_) ^|
echo  \___/^|_^|  \__,_^|\___, ^|_^|   \___/ \__,_^|^|_.__/ 
echo                   ^|___/                          
echo.
echo         Online Food Ordering Management System
echo =========================================================
echo.

echo System Information:
echo   - Backend Port: 3002
echo   - Frontend Port: 3003
echo   - Database: PostgreSQL (optional)
echo.

echo Checking environment...

:: Check Node.js installation
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo Node.js is not installed.
    echo Please download from https://nodejs.org
    pause
    exit /b 1
) else (
    echo Node.js installed
)

:: Check npm
npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo npm is not installed.
    pause
    exit /b 1
) else (
    echo npm installed
)

echo.
echo Choose an option:
echo.
echo   1. First time setup (Install dependencies + Start servers)
echo   2. Start all servers
echo   3. Start backend only  
echo   4. Start frontend only
echo   5. Stop all servers
echo   6. Exit
echo.

set /p choice="Enter your choice (1-6): "

if "%choice%"=="1" (
    echo.
    echo Installing dependencies and starting servers...
    call install-dependencies.bat
    if %errorlevel% neq 0 exit /b 1
    call start-all.bat
) else if "%choice%"=="2" (
    echo.
    echo Starting all servers...
    call start-all.bat
) else if "%choice%"=="3" (
    echo.
    echo Starting backend server...
    call start-backend.bat
) else if "%choice%"=="4" (
    echo.
    echo Starting frontend server...
    call start-frontend.bat
) else if "%choice%"=="5" (
    echo.
    echo Stopping all servers...
    call stop-all.bat
) else if "%choice%"=="6" (
    echo.
    echo Goodbye!
    exit /b 0
) else (
    echo.
    echo Invalid choice.
    pause
    goto :EOF
)

echo.
pause
