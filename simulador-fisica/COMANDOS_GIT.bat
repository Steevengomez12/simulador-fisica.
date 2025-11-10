@echo off
chcp 65001 >nul
color 0A
cls

echo.
echo ╔═══════════════════════════════════════════════════════════════╗
echo ║                                                               ║
echo ║     🚀 COMANDOS RÁPIDOS PARA GITHUB - SIMUCIRCUIT 🔌        ║
echo ║                                                               ║
echo ╚═══════════════════════════════════════════════════════════════╝
echo.
echo.
echo 📝 INSTRUCCIÓN: Copia y pega estos comandos en tu terminal
echo    (Reemplaza TU_USUARIO con tu nombre de usuario de GitHub)
echo.
echo ═══════════════════════════════════════════════════════════════
echo   PRIMER DESPLIEGUE
echo ═══════════════════════════════════════════════════════════════
echo.
echo git remote add origin https://github.com/TU_USUARIO/simulador-fisica.git
echo git branch -M main
echo git push -u origin main
echo.
echo ═══════════════════════════════════════════════════════════════
echo   ACTUALIZACIONES FUTURAS (cuando hagas cambios)
echo ═══════════════════════════════════════════════════════════════
echo.
echo git add .
echo git commit -m "Descripción de tus cambios"
echo git push
echo.
echo ═══════════════════════════════════════════════════════════════
echo   COMANDOS ÚTILES
echo ═══════════════════════════════════════════════════════════════
echo.
echo Ver estado:          git status
echo Ver historial:       git log --oneline
echo Ver remoto:          git remote -v
echo Deshacer cambios:    git restore .
echo.
echo ═══════════════════════════════════════════════════════════════
echo.
echo 📌 RECORDATORIO:
echo    1. Primero crea el repositorio en: https://github.com/new
echo    2. Nombre: simulador-fisica
echo    3. Tipo: Public
echo    4. Luego ejecuta los comandos de arriba
echo    5. Activa GitHub Pages en: Settings ^> Pages ^> Source: main
echo.
echo 🌐 Tu URL será: https://TU_USUARIO.github.io/simulador-fisica
echo.
echo ═══════════════════════════════════════════════════════════════
echo.
pause

