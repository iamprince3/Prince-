@echo off
setlocal
cd /d "%~dp0"
if not defined AIRBOARD_ASSETS if exist "D:\Project\Aerostring AI\dist\hand.task" set "AIRBOARD_ASSETS=D:\Project\Aerostring AI\dist"
where node >nul 2>nul
if errorlevel 1 (
 if exist "D:\Project\Aerostring AI\runtime\node.exe" (
  "D:\Project\Aerostring AI\runtime\node.exe" serve.mjs
 ) else (
  echo Node runtime not available.
  pause
 )
) else (
 node serve.mjs
)
