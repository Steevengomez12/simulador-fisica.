@echo off
echo ========================================
echo   GUIA DE DESPLIEGUE - GITHUB PAGES
echo ========================================
echo.
echo Esta guia te ayudara a desplegar SimuCircuit en GitHub Pages
echo.
echo PASO 1: Crear cuenta en GitHub (si no tienes)
echo    - Ve a https://github.com/signup
echo    - Crea tu cuenta gratis
echo.
echo PASO 2: Crear nuevo repositorio
echo    - En GitHub, haz clic en el boton "+" arriba a la derecha
echo    - Selecciona "New repository"
echo    - Nombre sugerido: simulador-fisica
echo    - Marca como "Public"
echo    - NO marques "Add a README file" (ya tenemos uno)
echo    - Haz clic en "Create repository"
echo.
echo PASO 3: Inicializar Git en este proyecto
echo    Ejecuta estos comandos en orden:
echo.
echo    cd C:\Users\steeven\Documents\simulador-fisica
echo    git init
echo    git add index.html app.js circuit-simulator.js styles.css README.md
echo    git commit -m "Initial commit: SimuCircuit"
echo.
echo PASO 4: Conectar con GitHub
echo    Reemplaza TU_USUARIO con tu nombre de usuario de GitHub:
echo.
echo    git remote add origin https://github.com/TU_USUARIO/simulador-fisica.git
echo    git branch -M main
echo    git push -u origin main
echo.
echo    Te pedira tu usuario y token de GitHub
echo.
echo PASO 5: Activar GitHub Pages
echo    - En tu repositorio de GitHub, ve a Settings
echo    - En el menu lateral, haz clic en "Pages"
echo    - En "Source", selecciona "main" branch
echo    - Haz clic en "Save"
echo    - Espera 1-2 minutos
echo.
echo PASO 6: Acceder a tu app
echo    Tu app estara disponible en:
echo    https://TU_USUARIO.github.io/simulador-fisica
echo.
echo ========================================
echo   METODO ALTERNATIVO (SIN GIT)
echo ========================================
echo.
echo Si prefieres NO usar comandos de Git:
echo.
echo 1. Ve a https://github.com/new
echo 2. Crea el repositorio "simulador-fisica" (Public)
echo 3. En el repositorio, haz clic en "uploading an existing file"
echo 4. Arrastra estos archivos:
echo    - index.html
echo    - app.js
echo    - circuit-simulator.js
echo    - styles.css
echo    - README.md
echo 5. Haz clic en "Commit changes"
echo 6. Ve a Settings ^> Pages
echo 7. Selecciona "main" branch y Save
echo 8. Listo! Tu URL sera: https://TU_USUARIO.github.io/simulador-fisica
echo.
echo ========================================
echo.
pause

