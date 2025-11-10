# Script para desplegar automáticamente a GitHub Pages
# Autor: SimuCircuit Deploy Assistant

Write-Host ""
Write-Host "╔═══════════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║                                                               ║" -ForegroundColor Cyan
Write-Host "║       🚀 DESPLIEGUE AUTOMÁTICO A GITHUB PAGES 🚀            ║" -ForegroundColor Cyan
Write-Host "║                  SimuCircuit v1.0                             ║" -ForegroundColor Cyan
Write-Host "║                                                               ║" -ForegroundColor Cyan
Write-Host "╚═══════════════════════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

# Verificar que estamos en el directorio correcto
$indexHtmlPath = "index.html"
if (-not (Test-Path $indexHtmlPath)) {
    Write-Host "❌ ERROR: No se encuentra index.html" -ForegroundColor Red
    Write-Host "   Asegúrate de ejecutar este script desde:" -ForegroundColor Yellow
    Write-Host "   C:\Users\steeven\Documents\simulador-fisica" -ForegroundColor Yellow
    Write-Host ""
    Read-Host "Presiona Enter para salir"
    exit
}

Write-Host "✅ Archivos encontrados correctamente" -ForegroundColor Green
Write-Host ""

# Pedir usuario de GitHub
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor DarkGray
Write-Host "📝 CONFIGURACIÓN" -ForegroundColor Yellow
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor DarkGray
Write-Host ""
$usuario = Read-Host "Ingresa tu usuario de GitHub"

if ([string]::IsNullOrWhiteSpace($usuario)) {
    Write-Host ""
    Write-Host "❌ ERROR: Debes ingresar un usuario" -ForegroundColor Red
    Read-Host "Presiona Enter para salir"
    exit
}

$repoUrl = "https://github.com/$usuario/simulador-fisica.git"
$pagesUrl = "https://$usuario.github.io/simulador-fisica"

Write-Host ""
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor DarkGray
Write-Host "🔍 VERIFICACIÓN" -ForegroundColor Yellow
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor DarkGray
Write-Host ""
Write-Host "📦 Repositorio: " -NoNewline -ForegroundColor Cyan
Write-Host "$repoUrl" -ForegroundColor White
Write-Host "🌐 URL final:   " -NoNewline -ForegroundColor Cyan
Write-Host "$pagesUrl" -ForegroundColor White
Write-Host ""

$confirmar = Read-Host "¿Es correcto? (S/N)"
if ($confirmar -ne "S" -and $confirmar -ne "s") {
    Write-Host "Operación cancelada" -ForegroundColor Yellow
    Read-Host "Presiona Enter para salir"
    exit
}

Write-Host ""
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor DarkGray
Write-Host "🚀 INICIANDO DESPLIEGUE" -ForegroundColor Yellow
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor DarkGray
Write-Host ""

# Paso 1: Verificar si el remote ya existe
Write-Host "⚙️  Paso 1/4: Configurando repositorio remoto..." -ForegroundColor Cyan

$remoteExists = git remote | Select-String -Pattern "origin" -Quiet
if ($remoteExists) {
    Write-Host "   ℹ️  Remote 'origin' ya existe, eliminando..." -ForegroundColor Yellow
    git remote remove origin
}

git remote add origin $repoUrl
if ($LASTEXITCODE -eq 0) {
    Write-Host "   ✅ Remote configurado correctamente" -ForegroundColor Green
} else {
    Write-Host "   ❌ Error al configurar remote" -ForegroundColor Red
    Read-Host "Presiona Enter para salir"
    exit
}

Write-Host ""

# Paso 2: Cambiar a rama main
Write-Host "⚙️  Paso 2/4: Configurando rama principal..." -ForegroundColor Cyan
git branch -M main
if ($LASTEXITCODE -eq 0) {
    Write-Host "   ✅ Rama cambiada a 'main'" -ForegroundColor Green
} else {
    Write-Host "   ⚠️  Advertencia: No se pudo cambiar rama (puede ser normal)" -ForegroundColor Yellow
}

Write-Host ""

# Paso 3: Push a GitHub
Write-Host "⚙️  Paso 3/4: Subiendo archivos a GitHub..." -ForegroundColor Cyan
Write-Host ""
Write-Host "   ⚠️  ATENCIÓN: Si pide contraseña, usa un Personal Access Token" -ForegroundColor Yellow
Write-Host "   📌 Créalo en: https://github.com/settings/tokens" -ForegroundColor Yellow
Write-Host ""

git push -u origin main

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "   ✅ Archivos subidos exitosamente a GitHub" -ForegroundColor Green
} else {
    Write-Host ""
    Write-Host "   ❌ Error al subir archivos" -ForegroundColor Red
    Write-Host ""
    Write-Host "   Posibles causas:" -ForegroundColor Yellow
    Write-Host "   • El repositorio no existe en GitHub" -ForegroundColor Yellow
    Write-Host "   • Credenciales incorrectas" -ForegroundColor Yellow
    Write-Host "   • No tienes permisos" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "   Solución:" -ForegroundColor Cyan
    Write-Host "   1. Ve a: https://github.com/new" -ForegroundColor Cyan
    Write-Host "   2. Crea el repositorio 'simulador-fisica' como Public" -ForegroundColor Cyan
    Write-Host "   3. Vuelve a ejecutar este script" -ForegroundColor Cyan
    Write-Host ""
    Read-Host "Presiona Enter para salir"
    exit
}

Write-Host ""

# Paso 4: Instrucciones finales
Write-Host "⚙️  Paso 4/4: Configurar GitHub Pages" -ForegroundColor Cyan
Write-Host ""
Write-Host "   📌 IMPORTANTE: Debes activar GitHub Pages manualmente" -ForegroundColor Yellow
Write-Host ""
Write-Host "   Sigue estos pasos:" -ForegroundColor White
Write-Host "   1. Ve a: https://github.com/$usuario/simulador-fisica/settings/pages" -ForegroundColor Cyan
Write-Host "   2. En 'Source', selecciona: 'main'" -ForegroundColor Cyan
Write-Host "   3. Click en 'Save'" -ForegroundColor Cyan
Write-Host "   4. Espera 2-3 minutos" -ForegroundColor Cyan
Write-Host ""

Write-Host ""
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor DarkGray
Write-Host "✅ DESPLIEGUE COMPLETADO" -ForegroundColor Green
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor DarkGray
Write-Host ""
Write-Host "🎉 ¡Tus archivos están en GitHub!" -ForegroundColor Green
Write-Host ""
Write-Host "📋 PRÓXIMOS PASOS:" -ForegroundColor Yellow
Write-Host ""
Write-Host "   1. Abre: https://github.com/$usuario/simulador-fisica/settings/pages" -ForegroundColor Cyan
Write-Host "   2. Configura Source: main" -ForegroundColor Cyan
Write-Host "   3. Espera 2-3 minutos" -ForegroundColor Cyan
Write-Host "   4. Accede a: $pagesUrl" -ForegroundColor Cyan
Write-Host ""
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor DarkGray
Write-Host ""

# Ofrecer abrir el navegador
$abrirNavegador = Read-Host "¿Quieres abrir la página de configuración ahora? (S/N)"
if ($abrirNavegador -eq "S" -or $abrirNavegador -eq "s") {
    Start-Process "https://github.com/$usuario/simulador-fisica/settings/pages"
    Write-Host ""
    Write-Host "✅ Abriendo navegador..." -ForegroundColor Green
}

Write-Host ""
Write-Host "🎊 ¡Gracias por usar SimuCircuit Deploy Assistant!" -ForegroundColor Magenta
Write-Host ""
Read-Host "Presiona Enter para salir"

