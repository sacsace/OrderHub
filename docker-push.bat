@echo off
chcp 65001 > nul
echo =============================================
echo   OrderHub Docker Registry Push
echo   Docker Account: minsub.lee@gmail.com
echo =============================================
echo.

echo Building and pushing images to Docker Hub...
echo.

echo 1. Building backend image...
docker build -t minsub.lee@gmail.com/orderhub-backend:latest ./backend
if %errorlevel% neq 0 (
    echo Backend build failed!
    pause
    exit /b 1
)

echo.
echo 2. Building frontend image...
docker build -t minsub.lee@gmail.com/orderhub-frontend:latest ./frontend
if %errorlevel% neq 0 (
    echo Frontend build failed!
    pause
    exit /b 1
)

echo.
echo 3. Pushing backend image...
docker push minsub.lee@gmail.com/orderhub-backend:latest
if %errorlevel% neq 0 (
    echo Backend push failed! Make sure you're logged in: docker login
    pause
    exit /b 1
)

echo.
echo 4. Pushing frontend image...
docker push minsub.lee@gmail.com/orderhub-frontend:latest
if %errorlevel% neq 0 (
    echo Frontend push failed! Make sure you're logged in: docker login
    pause
    exit /b 1
)

echo.
echo =============================================
echo   Images pushed successfully!
echo   
echo   Backend: minsub.lee@gmail.com/orderhub-backend:latest
echo   Frontend: minsub.lee@gmail.com/orderhub-frontend:latest
echo =============================================
echo.

pause
