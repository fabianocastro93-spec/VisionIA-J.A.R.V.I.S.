@echo off
title VisionIA - J.A.R.V.I.S. Copilot
cd /d "%~dp0"
echo =====================================================================
echo                VISION IA - J.A.R.V.I.S. COPILOT
echo =====================================================================
echo.
echo Iniciando servidor neural com HTTPS para conexao mobile...
echo.
start "" https://localhost:8443
python server.py
pause
