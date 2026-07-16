@echo off
title Blog Reference Manager
echo ==============================================
echo Iniciando el Gestor de Referencias...
echo ==============================================
echo.
echo Abriendo el navegador...
start http://localhost:3000

echo.
echo Iniciando el servidor local... (No cierres esta ventana mientras uses la app)
npm run dev
