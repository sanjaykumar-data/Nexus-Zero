@echo off
setlocal
cd /d "%~dp0"
set "NEXUS_MODEL=qwen3:1.7b"
where ollama >nul 2>&1
if errorlevel 1 goto missing
ollama list >nul 2>&1
if errorlevel 1 goto offline
for %%M in (qwen3:1.7b qwen2.5:1.5b qwen3:0.6b) do (
 ollama show %%M >nul 2>&1
 if not errorlevel 1 (
   set "NEXUS_MODEL=%%M"
   goto ready
 )
)
choice /M "No supported model installed. Download Qwen3 1.7B (about 1.4 GB)"
if errorlevel 2 goto end
echo Downloading Qwen3 1.7B for local use. Approximately 1.4 GB.
ollama pull %NEXUS_MODEL%
if errorlevel 1 goto offline
:ready
echo Using %NEXUS_MODEL% locally.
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
