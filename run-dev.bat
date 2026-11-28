@echo off
title Taskflow Desktop
cd /d "%~dp0"
if not exist node_modules (
  echo Installing dependencies first...
  call npm install
)
node scripts\fix-electron-path.js
call npm start
