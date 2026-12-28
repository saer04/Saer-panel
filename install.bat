@echo off
chcp 65001 >nul
title Установка Saer Panel
set "SRC=%~dp0"
set "DST=%APPDATA%\Adobe\CEP\extensions"
tasklist /FI "IMAGENAME eq AfterFX.exe" | find /I "AfterFX.exe" >nul && echo Сначала закройте After Effects. && pause && exit /b 1
for %%V in (9 10 11 12 13) do reg add HKCU\Software\Adobe\CSXS.%%V /v PlayerDebugMode /t REG_SZ /d 1 /f >nul
call :copy com.saer.panel
if exist "%DST%\com.saer.panel.test" rmdir /S /Q "%DST%\com.saer.panel.test"
if exist "%ProgramFiles(x86)%\Common Files\Adobe\CEP\extensions\com.saer.panel" echo ВНИМАНИЕ: есть старая копия в Program Files (x86). Удалите её, чтобы не было дубля.
echo.
echo Готово. Откройте After Effects: Window - Extensions - Saer Panel
pause
exit /b

:copy
if not exist "%SRC%%1\CSXS\manifest.xml" echo Не найдена папка %1. Сначала распакуйте весь архив.& exit /b 1
if exist "%DST%\%1" rmdir /S /Q "%DST%\%1"
xcopy "%SRC%%1" "%DST%\%1" /E /I /Y /Q >nul
if errorlevel 1 echo Ошибка копирования %1& exit /b 1
echo Установлено: %1
exit /b
