@echo off
setlocal
cd /d "%~dp0"
if exist ".tools\node\node.exe" (
  set "PATH=%~dp0.tools\node;%PATH%"
  set "npm_config_prefix=%~dp0.tools\node"
)
call npm.cmd %*
exit /b %errorlevel%
