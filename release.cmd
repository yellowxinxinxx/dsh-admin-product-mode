@echo off
setlocal
rem 发版入口：双击或在本目录执行
rem   release.cmd                       -> patch 版本 +1
rem   release.cmd -Bump minor -Message "..." 
rem   release.cmd -Version 0.4.0
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0release.ps1" %*
exit /b %ERRORLEVEL%
