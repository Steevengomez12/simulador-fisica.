@echo off
chcp 65001 >nul
color 0C
cls

echo.
echo ╔═══════════════════════════════════════════════════════════════╗
echo ║                                                               ║
echo ║          🔧 SOLUCIÓN ERROR 404 - GITHUB PAGES 🔧             ║
echo ║                                                               ║
echo ╚═══════════════════════════════════════════════════════════════╝
echo.
echo.
echo ❌ ERROR 404 DETECTADO
echo.
echo El problema es que los archivos NO están en GitHub todavía.
echo.
echo ═══════════════════════════════════════════════════════════════
echo   ¿QUÉ HACER AHORA?
echo ═══════════════════════════════════════════════════════════════
echo.
echo OPCIÓN 1: SUBIR CON GIT (Recomendado)
echo ─────────────────────────────────────────────────────────────
echo.
echo 1. Asegúrate de haber creado el repositorio en GitHub:
echo    👉 https://github.com/new
echo    - Nombre: simulador-fisica
echo    - Tipo: Public
echo.
echo 2. Copia y pega estos comandos (REEMPLAZA TU_USUARIO):
echo.
echo    git remote add origin https://github.com/TU_USUARIO/simulador-fisica.git
echo    git branch -M main
echo    git push -u origin main
echo.
echo 3. Ve a GitHub ^> Settings ^> Pages ^> Source: main ^> Save
echo.
echo 4. Espera 2-3 minutos y recarga tu página
echo.
echo ═══════════════════════════════════════════════════════════════
echo.
echo OPCIÓN 2: SUBIR MANUALMENTE (Sin Git)
echo ─────────────────────────────────────────────────────────────
echo.
echo 1. Ve a tu repositorio en GitHub
echo.
echo 2. Click en "Add file" ^> "Upload files"
echo.
echo 3. Arrastra estos archivos:
echo    - index.html
echo    - app.js
echo    - circuit-simulator.js
echo    - styles.css
echo    - README.md
echo.
echo 4. Click "Commit changes"
echo.
echo 5. Settings ^> Pages ^> Source: main ^> Save
echo.
echo ═══════════════════════════════════════════════════════════════
echo.
echo ⚡ COMANDOS LISTOS PARA COPIAR
echo ═══════════════════════════════════════════════════════════════
echo.
set /p usuario="Ingresa tu usuario de GitHub: "
echo.
echo Copia y pega estos comandos en orden:
echo.
echo git remote add origin https://github.com/%usuario%/simulador-fisica.git
echo git branch -M main
echo git push -u origin main
echo.
echo ═══════════════════════════════════════════════════════════════
echo.
echo 📌 NOTAS IMPORTANTES:
echo.
echo - Si pide contraseña, usa un Personal Access Token (no tu contraseña)
echo - Créalo en: https://github.com/settings/tokens
echo - Marca la opción "repo" al crear el token
echo.
echo ═══════════════════════════════════════════════════════════════
echo.
echo ✅ DESPUÉS DE SUBIR:
echo.
echo 1. Ve a: https://github.com/%usuario%/simulador-fisica
echo 2. Verifica que veas los archivos
echo 3. Settings ^> Pages ^> Source: main ^> Save
echo 4. Espera 2-3 minutos
echo 5. Accede a: https://%usuario%.github.io/simulador-fisica
echo.
echo ═══════════════════════════════════════════════════════════════
echo.
pause

