@echo off
setlocal
set NODE_BIN=C:\Users\User\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe
if exist "%NODE_BIN%" (
  "%NODE_BIN%" src/cli/simulateWhatsapp.js
) else (
  node src/cli/simulateWhatsapp.js
)
