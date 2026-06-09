@echo off
echo Checking if port 5000 is in use...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :5000 ^| findstr LISTENING') do (
    echo Killing process on port 5000: %%a
    taskkill /F /PID %%a >nul 2>&1
)
echo Starting backend server...
node server.js
