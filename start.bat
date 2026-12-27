@echo off
setlocal EnableDelayedExpansion
title Roastline - AI Cafe Finder
cd /d "%~dp0"

echo ==============================================
echo   Roastline (AI Cafe Finder) - Local Launcher
echo ==============================================
echo.

where node >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js is not installed or not in PATH.
    pause
    exit /b 1
)

where pnpm >nul 2>&1
if errorlevel 1 (
    echo [ERROR] pnpm is not installed. Run: npm install -g pnpm
    pause
    exit /b 1
)

if not exist ".env" (
    echo [SETUP] Creating .env from .env.example...
    powershell -NoProfile -Command "$bytes = New-Object byte[] 32; [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes); $s = [Convert]::ToBase64String($bytes); (Get-Content '.env.example') -replace 'replace-with-a-strong-random-secret-at-least-32-chars', $s | Set-Content '.env'"
    echo [INFO] Created .env with a random NEXTAUTH_SECRET.
    echo [INFO] Add OPENAI_API_KEY anytime to switch from Local Parser to Live OpenAI.
    echo.
)

if not exist "node_modules" (
    echo [SETUP] Installing dependencies with pnpm...
    call pnpm install
    if errorlevel 1 (
        echo [ERROR] pnpm install failed.
        pause
        exit /b 1
    )
)

echo [DB] Checking Docker for local PostgreSQL (port 5433)...
docker info >nul 2>&1
if errorlevel 1 (
    echo [WARN] Docker Desktop is not running.
    echo        Start Docker Desktop for local Postgres, OR set a Supabase/hosted DATABASE_URL in .env.
    call pnpm prisma generate
) else (
    docker compose up -d
    set READY=0
    for /l %%i in (1,1,15) do (
        if !READY!==0 (
            docker exec cafe-finder-postgres pg_isready -U cafe -d cafe_finder >nul 2>&1
            if not errorlevel 1 (
                set READY=1
            ) else (
                timeout /t 2 /nobreak >nul
            )
        )
    )
    if !READY!==1 (
        echo [DB] PostgreSQL is ready on localhost:5433.
    ) else (
        echo [WARN] PostgreSQL did not report ready within 30s.
    )
    call pnpm prisma generate
    call pnpm prisma db push --skip-generate
    echo [DB] Applying Row-Level Security policies (prisma/rls.sql)...
    type prisma\rls.sql | docker exec -i cafe-finder-postgres psql -U cafe -d cafe_finder >nul 2>&1
    echo [DB] Seeding Mumbai demo cafes and users...
    call pnpm tsx prisma/seed.ts
)

set PORT=3000
netstat -ano | findstr ":3000 " | findstr "LISTENING" >nul 2>&1
if not errorlevel 1 (
    echo [INFO] Port 3000 is occupied; using port 3002.
    set PORT=3002
)

echo.
echo ==============================================
echo   Starting at: http://localhost:!PORT!
echo   Demo login : maya@roastline.local / CafePass123!
echo   Privacy check user: stranger@roastline.local / CafePass123!
echo   Press Ctrl+C to stop the server.
echo ==============================================
echo.

start /b cmd /c "timeout /t 4 /nobreak >nul && start http://localhost:!PORT!"
call pnpm exec next dev -p !PORT!

echo.
pause
