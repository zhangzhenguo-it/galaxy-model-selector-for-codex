@echo off
chcp 65001 >nul
setlocal
pushd "%~dp0" || exit /b 1
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Install Node.js 20.0.0 or newer, then run this file again.
  pause
  popd
  exit /b 1
)
node.exe ".\launch.mjs" %*
set "RC=%ERRORLEVEL%"
if not "%RC%"=="0" pause
popd
exit /b %RC%
