@echo off
setlocal
cd /d "%~dp0"
set "NEXUS_MODEL=qwen3:1.7b"
where ollama >nul 2>&1
if errorlevel 1 goto missing
ollama list >nul 2>&1
if errorlevel 1 goto offline
ollama show %NEXUS_MODEL% >nul 2>&1
if not errorlevel 1 goto ready
echo Downloading Qwen3 1.7B for local use. Approximately 1.4 GB.
ollama pull %NEXUS_MODEL%
if errorlevel 1 goto offline
:ready
call start.bat
exit /b
:missing
echo Install Ollama from https://ollama.com/download/windows and reopen this file.
goto end
:offline
echo Start the Ollama app and check your connection for the first model download.
:end
echo You can use start.bat for PDF search without AI.
pause
