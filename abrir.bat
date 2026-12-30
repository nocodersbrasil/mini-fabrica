@echo off
setlocal
title Mini fabrica LIGADA - feche esta janela para desligar
cd /d "%~dp0"

if exist "%~dp0back\servidor.py" goto conferir
echo.
echo Faltam arquivos do projeto ao lado deste abrir.bat.
echo Abra o abrir.bat que fica dentro da pasta da Mini fabrica.
goto falhou

:conferir
if exist "%~dp0.venv\Scripts\python.exe" goto ligar
echo.
echo A Mini fabrica ainda precisa ser preparada neste computador.
echo Abra primeiro o instalar.bat. Quando terminar, volte ao abrir.bat.
goto falhou

:ligar
echo Ligando a Mini fabrica...
"%~dp0.venv\Scripts\python.exe" -X utf8 "%~dp0back\servidor.py" %*
if errorlevel 1 goto falhou
exit /b 0

:falhou
echo.
pause
exit /b 1
