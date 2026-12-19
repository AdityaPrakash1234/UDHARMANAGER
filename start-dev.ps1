# Convenience script to launch both Flask backend and Next.js frontend on Windows PowerShell
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "Starting UDHARMANAGER Backend (http://localhost:5000)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root\backend'; .\.venv\Scripts\alembic.exe upgrade head; .\.venv\Scripts\python.exe run.py"

Write-Host "Starting UDHARMANAGER Frontend (http://localhost:3000)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root\frontend'; npm.cmd run dev"
