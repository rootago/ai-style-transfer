@echo off
cd /d "%~dp0"
python -B scripts\preview.py
if errorlevel 1 pause
