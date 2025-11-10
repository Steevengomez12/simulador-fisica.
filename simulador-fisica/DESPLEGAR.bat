@echo off
echo.
echo ========================================
echo   DESPLEGAR A GITHUB PAGES
echo ========================================
echo.
echo Iniciando script de despliegue...
echo.
powershell -ExecutionPolicy Bypass -File "%~dp0deploy.ps1"
pause

