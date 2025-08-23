@echo off
chcp 65001 > nul
echo =============================================
echo   OrderHub Docker Development Environment
echo =============================================
echo.

echo Choose an option:
echo.
echo   1. Start all services (with build)
echo   2. Start all services (existing images)
echo   3. Stop all services
echo   4. Rebuild and restart
echo   5. View logs
echo   6. Clean up (remove containers and images)
echo   7. Database only
echo   8. Exit
echo.

set /p choice="Enter your choice (1-8): "

if "%choice%"=="1" (
    echo.
    echo Building and starting all services...
    docker-compose up --build -d
    echo.
    echo Services started! Access points:
    echo   Frontend: http://localhost:3004
    echo   Backend API: http://localhost:3003/api
    echo   Database: localhost:5432
) else if "%choice%"=="2" (
    echo.
    echo Starting all services...
    docker-compose up -d
) else if "%choice%"=="3" (
    echo.
    echo Stopping all services...
    docker-compose down
) else if "%choice%"=="4" (
    echo.
    echo Rebuilding and restarting...
    docker-compose down
    docker-compose up --build -d
) else if "%choice%"=="5" (
    echo.
    echo Viewing logs (Press Ctrl+C to exit)...
    docker-compose logs -f
) else if "%choice%"=="6" (
    echo.
    echo Cleaning up...
    docker-compose down -v --rmi all
    docker system prune -f
) else if "%choice%"=="7" (
    echo.
    echo Starting database only...
    docker-compose up database -d
) else if "%choice%"=="8" (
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
