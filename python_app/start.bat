@echo off
setlocal
cd /d "%~dp0"
if not exist app.py goto missing
if not exist requirements.txt goto missing
if not exist index.html goto missing
if exist .venv\Scripts\python.exe goto check
echo Creating Nexus Zero environment...
py -3.12 -m venv .venv
if not errorlevel 1 goto check
python -m venv .venv
if errorlevel 1 goto pythonerror
:check
set "PY=.venv\Scripts\python.exe"
"%PY%" -c "import sys;sys.exit(sys.version_info < (3,10))"
if errorlevel 1 goto pythonerror
if not exist .venv\ready-v2 goto install
"%PY%" -c "import app"
if not errorlevel 1 goto run
:install
echo Installing dependencies. Keep this window open. Internet is required for setup.
"%PY%" -m pip install --prefer-binary -r requirements.txt
if errorlevel 1 goto installerror
"%PY%" -c "import app"
if errorlevel 1 goto failed
echo ready > .venv\ready-v2
:run
echo Starting Nexus Zero. Keep this window open while using the app.
"%PY%" app.py --open
if errorlevel 1 goto failed
exit /b 0
:missing
echo Extract the entire ZIP before running start.bat from python_app.
goto failed
:pythonerror
echo Install Python 3.12 with Add Python to PATH selected. Retry in a freshly extracted folder.
goto failed
:installerror
echo Setup failed. Check your internet connection and the pip error above.
:failed
echo Nexus Zero could not start. Please share the last error above for troubleshooting.
pause
exit /b 1
