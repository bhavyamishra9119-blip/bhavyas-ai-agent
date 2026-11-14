@echo off
title Bhavya AI Agent Launcher
cd /d "%~dp0"

echo ===================================================
echo             BHAVYA'S AI AGENT WORKSPACE
echo ===================================================
echo.

:: Free port 3000 if occupied
echo Cleaning port 3000...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :3000') do taskkill /f /pid %%a >nul 2>&1

echo Checking dependencies...
if exist "node_modules\electron" goto :start_app

echo Electron is not installed.
echo Installing dependencies (this may take a minute)...
call npm install
if %errorlevel% neq 0 goto :install_error

:start_app
echo Starting Desktop App Workspace...
call npx electron .
if %errorlevel% neq 0 goto :run_error
goto :end

:install_error
echo.
echo Error: npm install failed.
pause
goto :end

:run_error
echo.
echo Error: Electron failed to start.
pause

:end
echo.
echo Batch process finished.
pause
