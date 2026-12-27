@echo off
cd /d "%~dp0"
echo Suomiscroll is running. Keep this window open. Close it to stop.
set "SERVER=import http.server as h,threading,webbrowser;S=h.SimpleHTTPRequestHandler;e=S.end_headers;S.end_headers=lambda s:(s.send_header('Cache-Control','no-store'),e(s));threading.Timer(1.5,webbrowser.open,['http://localhost:8000/']).start();h.test(HandlerClass=S,port=8000)"
where py >nul 2>nul && (py -c "%SERVER%") || (python -c "%SERVER%")
pause
