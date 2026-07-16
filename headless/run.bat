@echo off
cd /d "%~dp0"
"C:\Program Files\nodejs\node.exe" run.mjs >> "%~dp0runcert.log" 2>&1
