@echo off
cd /d "%~dp0"
if not exist .venv\Scripts\python.exe python -m venv .venv
if errorlevel 1 goto failed
if not exist .venv\installed (
 .venv\Scripts\python.exe -m pip install -r requirements.txt
 if errorlevel 1 goto failed
 echo ready > .venv\installed
)
echo Open http://127.0.0.1:8765 in your browser
.venv\Scripts\python.exe app.py
:failed
pause
