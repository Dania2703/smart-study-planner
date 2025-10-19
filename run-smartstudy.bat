@echo off
setlocal ENABLEDELAYEDEXPANSION
title Smart Study Planner - Launcher

REM ---- Paths (based on this file's location) ----
set "ROOT=%~dp0"
set "BACK=%ROOT%backend"
set "FRONT=%ROOT%frontend"
set "VENV_PY=%BACK%\venv\Scripts\python.exe"
set "LOG=%ROOT%run.log"

echo ==== %date% %time% ==== > "%LOG%"
echo ROOT: %ROOT%>>"%LOG%"

REM ---- Quick sanity checks ----
if not exist "%BACK%\app\main.py" (
  echo [ERROR] Can't find backend at "%BACK%". >> "%LOG%"
  echo Put this .bat in the folder that contains "backend" and "frontend".
  pause
  exit /b 1
)
if not exist "%FRONT%\package.json" (
  echo [ERROR] Can't find frontend at "%FRONT%". >> "%LOG%"
  echo Put this .bat in the folder that contains "backend" and "frontend".
  pause
  exit /b 1
)

REM ---- Backend: create venv + deps on first run ----
if not exist "%VENV_PY%" (
  echo [+] Creating backend venv...>>"%LOG%"
  pushd "%BACK%"
  py -3 -m venv venv >>"%LOG%" 2>&1 || python -m venv venv >>"%LOG%" 2>&1
  if not exist "venv\Scripts\python.exe" (
    echo [ERROR] Python venv creation failed. Is Python installed and on PATH? >>"%LOG%"
    echo Failed to create virtual environment. See run.log for details.
    pause
    exit /b 1
  )
  echo [+] Installing backend deps...>>"%LOG%"
  "venv\Scripts\python.exe" -m pip install --upgrade pip >>"%LOG%" 2>&1
  if exist "requirements.txt" "venv\Scripts\python.exe" -m pip install -r requirements.txt >>"%LOG%" 2>&1
  "venv\Scripts\python.exe" -m pip install "uvicorn[standard]" fastapi >>"%LOG%" 2>&1
  popd
)

REM ---- Frontend: install deps on first run ----
if not exist "%FRONT%\node_modules" (
  echo [+] Installing frontend deps...>>"%LOG%"
  pushd "%FRONT%"
  call npm ci >>"%LOG%" 2>&1 || call npm install >>"%LOG%" 2>&1
  popd
)

REM ---- Launch both (each in its own window) ----
echo Launching servers...>>"%LOG%"
start "" cmd /k "cd /d "%BACK%" && "%VENV_PY%" -m uvicorn app.main:app --reload --port 8000"
start "" cmd /k "cd /d "%FRONT%" && npm run dev"

echo If windows didn't open, check "%LOG%" for errors.
pause
