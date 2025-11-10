# 🚀 INSTRUCCIONES FINALES PARA DESPLEGAR EN GITHUB PAGES

¡Tu proyecto está listo para ser desplegado! Ya inicialicé Git y creé el primer commit.

## 📋 PASOS SIGUIENTES (Elige una opción)

---

## ✅ OPCIÓN 1: DESPLIEGUE RÁPIDO (SIN GIT - MÁS FÁCIL)

### Paso 1: Crear Repositorio en GitHub
1. Ve a: https://github.com/new
2. **Nombre del repositorio**: `simulador-fisica` (o el que prefieras)
3. **Descripción** (opcional): "Simulador Interactivo de Circuitos Eléctricos"
4. Selecciona **"Public"** (para que GitHub Pages funcione gratis)
5. **NO** marques "Add a README file"
6. Haz clic en **"Create repository"**

### Paso 2: Subir Archivos Directamente
1. En el repositorio recién creado, haz clic en **"uploading an existing file"**
2. Arrastra estos archivos desde `C:\Users\steeven\Documents\simulador-fisica`:
   - ✅ `index.html`
   - ✅ `app.js`
   - ✅ `circuit-simulator.js`
   - ✅ `styles.css`
   - ✅ `README.md`
3. Escribe un mensaje: "Initial commit"
4. Haz clic en **"Commit changes"**

### Paso 3: Activar GitHub Pages
1. En tu repositorio, ve a **"Settings"** (arriba a la derecha)
2. En el menú lateral izquierdo, busca **"Pages"**
3. En **"Source"**, selecciona **"main"** branch
4. Haz clic en **"Save"**
5. Espera 1-2 minutos

### Paso 4: ¡Listo! Accede a tu App
Tu aplicación estará disponible en:
```
https://TU_USUARIO.github.io/simulador-fisica
```

Reemplaza `TU_USUARIO` con tu nombre de usuario de GitHub.

---

## 🔧 OPCIÓN 2: USANDO GIT (DESDE LA TERMINAL)

Ya inicialicé el repositorio local. Solo necesitas:

### Paso 1: Crear Repositorio en GitHub
1. Ve a: https://github.com/new
2. **Nombre**: `simulador-fisica`
3. Selecciona **"Public"**
4. **NO** marques "Add a README file"
5. Haz clic en **"Create repository"**

### Paso 2: Conectar y Subir (Ejecuta en terminal)

**IMPORTANTE**: Reemplaza `TU_USUARIO` con tu nombre de usuario de GitHub

```bash
# Ya hicimos: git init y git commit

# Conectar con GitHub (REEMPLAZA TU_USUARIO)
git remote add origin https://github.com/TU_USUARIO/simulador-fisica.git

# Cambiar rama a main
git branch -M main

# Subir a GitHub
git push -u origin main
```

**Nota**: Te pedirá autenticación. Si es tu primera vez:
- Usuario: tu nombre de usuario de GitHub
- Contraseña: Necesitas crear un **Personal Access Token**
  - Ve a: https://github.com/settings/tokens
  - "Generate new token (classic)"
  - Marca "repo"
  - Copia el token y úsalo como contraseña

### Paso 3: Activar GitHub Pages
1. En tu repositorio de GitHub, ve a **Settings > Pages**
2. En **"Source"**, selecciona **"main"** branch
3. Haz clic en **"Save"**
4. Espera 1-2 minutos

### Paso 4: Acceder a tu App
```
https://TU_USUARIO.github.io/simulador-fisica
```

---

## 🎯 COMANDOS RÁPIDOS PARA ACTUALIZACIONES FUTURAS

Cuando hagas cambios al código y quieras actualizar el sitio:

```bash
git add .
git commit -m "Descripción de los cambios"
git push
```

¡Eso es todo! GitHub Pages se actualizará automáticamente en 1-2 minutos.

---

## 🆘 SOLUCIÓN DE PROBLEMAS

### ❌ Error: "remote origin already exists"
```bash
git remote remove origin
git remote add origin https://github.com/TU_USUARIO/simulador-fisica.git
```

### ❌ Error de autenticación
- Usa un **Personal Access Token** en lugar de contraseña
- Créalo en: https://github.com/settings/tokens

### ❌ La página no carga
- Verifica que el repositorio sea **Public**
- Ve a Settings > Pages y confirma que está activado
- Espera 5 minutos y limpia caché del navegador (Ctrl+F5)

### ❌ Error 404
- Asegúrate de que `index.html` esté en la raíz del repositorio
- Verifica la URL: debe ser `https://usuario.github.io/simulador-fisica`

---

## 📱 COMPARTIR TU APLICACIÓN

Una vez desplegada, puedes compartir la URL con quien quieras:

```
🔗 https://TU_USUARIO.github.io/simulador-fisica
```

¡Cualquier persona con internet podrá usar tu simulador!

---

## 🎓 RECURSOS ADICIONALES

- **Documentación GitHub Pages**: https://pages.github.com/
- **Guía Git**: https://git-scm.com/book/es/v2
- **Tokens de acceso**: https://docs.github.com/es/authentication/keeping-your-account-and-data-secure/creating-a-personal-access-token

---

## ✅ CHECKLIST FINAL

- [ ] Crear cuenta en GitHub (si no tienes)
- [ ] Crear repositorio "simulador-fisica" como Public
- [ ] Subir archivos (método 1) o conectar Git (método 2)
- [ ] Activar GitHub Pages en Settings > Pages
- [ ] Esperar 1-2 minutos
- [ ] Acceder a https://TU_USUARIO.github.io/simulador-fisica
- [ ] ¡COMPARTIR CON EL MUNDO! 🎉

---

**¿Necesitas ayuda?** Abre un issue en tu repositorio o busca en Google "GitHub Pages tutorial"

**¡ÉXITO CON TU DESPLIEGUE!** 🚀

