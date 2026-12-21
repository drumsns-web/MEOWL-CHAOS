@echo off
cd /d "%~dp0"
echo MEOWL CHAOS - open http://127.0.0.1:8080/ in your browser.
where node >nul 2>nul
if %errorlevel%==0 (
  node server.mjs
  goto end
)
where py >nul 2>nul
if %errorlevel%==0 (
  py -3 -m http.server 8080 --bind 127.0.0.1 --directory dist
  goto end
)
where python >nul 2>nul
if %errorlevel%==0 (
  python -m http.server 8080 --bind 127.0.0.1 --directory dist
  goto end
)
echo Install Node.js or Python 3 first.
:end
pause
