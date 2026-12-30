@echo off
setlocal
title Mini fabrica de reels - testar a chave
cd /d "%~dp0"

if exist "%~dp0.venv\Scripts\python.exe" goto testar
echo.
echo A Mini fabrica ainda precisa ser preparada neste computador.
echo Abra primeiro o instalar.bat. Quando terminar, volte aqui.
echo.
pause
exit /b 1

:testar
"%~dp0.venv\Scripts\python.exe" -X utf8 "%~dp0ferramentas\testar_chave.py"
set "RESULTADO=%ERRORLEVEL%"
pause
exit /b %RESULTADO%
