# 🔌 SimuCircuit - Simulador Interactivo de Circuitos Eléctricos

## 🔋 Descripción

SimuCircuit es un simulador interactivo de circuitos eléctricos basado en web que permite diseñar, construir y analizar circuitos eléctricos con componentes reales. Implementa las leyes fundamentales de electricidad incluyendo:

- **Ley de Ohm** (V = I × R)
- **Ley de Kirchhoff** (corrientes y voltajes)
- **Análisis de circuitos serie y paralelo**
- **Detección de cortocircuitos**
- **Cálculo de potencia y energía**

## ✨ Características Principales

### 🔧 Componentes Disponibles
- **Fuentes de Energía**: Baterías de 5V y 9V
- **Componentes Pasivos**: Resistencias (con código de colores automático), Capacitores
- **Componentes Activos**: LEDs multicolor, Bombillas con brillo variable, Mini Motor con Hélice
- **Controles**: Interruptores interactivos
- **Conexiones**: Tierra, Cables flexibles con puntos libres

### ⚡ Funcionalidades
- ✅ **Circuitos en Serie y Paralelo**: Crea circuitos complejos
- ✅ **Simulación en Tiempo Real**: Visualiza el flujo de corriente con animaciones
- ✅ **Interruptores Dinámicos**: Controla el circuito durante la simulación
- ✅ **Código de Colores Automático**: Las resistencias muestran bandas según su valor
- ✅ **Detección de Cortocircuitos**: Con animación de explosión realista
- ✅ **LEDs Multicolor**: Personaliza el color de cada LED
- ✅ **Motor con Hélice**: Velocidad variable según el voltaje aplicado
- ✅ **Bombillas Realistas**: Intensidad luminosa proporcional a la corriente
- ✅ **Zoom y Pan Precisos**: Navegación fluida del canvas
- ✅ **Rotación de Componentes**: Orienta elementos en cualquier dirección
- ✅ **7 Ejemplos Precargados**: Circuitos listos para aprender

## 🚀 Uso Rápido

### 🌐 Versión en Línea
Accede directamente a: **[SimuCircuit en GitHub Pages](https://tuusuario.github.io/simulador-fisica)**

### 💻 Ejecución Local
1. Descarga o clona este repositorio
2. Abre `index.html` en tu navegador
3. ¡Comienza a crear circuitos!

### 🎨 Creando Circuitos
1. **Arrastra componentes** desde el panel lateral al canvas
2. **Haz clic en los terminales** (círculos de colores) para conectar cables
3. **Doble clic** en componentes para editar propiedades (voltaje, resistencia, color, etc.)
4. **Presiona "Simular"** para activar el circuito y ver las animaciones
5. **Usa los interruptores** (doble clic) durante la simulación para controlar el flujo

### ⌨️ Atajos de Teclado
- **R**: Rotar componente seleccionado 90°
- **Delete/Backspace**: Eliminar componente seleccionado
- **+ / =**: Acercar zoom
- **- / _**: Alejar zoom
- **0**: Restablecer zoom al 100%
- **ESC**: Cancelar conexión o deseleccionar

## 📚 Ejemplos Incluidos

Selecciona desde el menú "📚 Cargar Ejemplo...":

1. **⚡ Circuito en Paralelo**: 3 LEDs (Rojo, Verde, Azul) con resistencias diferentes
2. **🔗 Circuito en Serie**: LED amarillo con interruptor y resistencia
3. **⚙️ Motor con Hélice**: Demostración de componentes electromecánicos
4. **🔀 Circuito Mixto**: Combinación serie-paralelo con LED y bombilla
5. **🔋 Carga de Capacitor**: Circuito RC con LED indicador
6. **💡 Control de Bombillas**: 2 bombillas controladas independientemente
7. **⚠️ Cortocircuito**: Demostración educativa de seguridad eléctrica

## 🛠️ Tecnologías

- **HTML5 Canvas**: Renderizado gráfico de alta performance
- **JavaScript ES6+**: Lógica de simulación y física
- **CSS3**: Diseño moderno, responsive y accesible
- **Sin dependencias externas**: 100% código nativo

## 📖 Principios Físicos Implementados

El simulador calcula en tiempo real:

- **Ley de Ohm**: V = I × R
- **Potencia Eléctrica**: P = V × I
- **Resistencia en Serie**: R_total = R₁ + R₂ + R₃ + ...
- **Resistencia en Paralelo**: 1/R_total = 1/R₁ + 1/R₂ + 1/R₃ + ...
- **Energía en Capacitores**: E = ½CV²
- **Caída de voltaje en componentes**
- **Distribución de corriente**

## 🌐 Desplegar en GitHub Pages

### Opción 1: Desde GitHub Web (Más Fácil)

1. **Crear repositorio en GitHub**
   - Ve a [GitHub](https://github.com) e inicia sesión
   - Haz clic en "New repository"
   - Nombre: `simulador-fisica` (o el que prefieras)
   - Marca como "Public"
   - Crea el repositorio

2. **Subir archivos**
   - En el repositorio, haz clic en "uploading an existing file"
   - Arrastra estos archivos:
     - `index.html`
     - `app.js`
     - `circuit-simulator.js`
     - `styles.css`
     - `README.md`
   - Haz commit

3. **Activar GitHub Pages**
   - Ve a Settings > Pages
   - En "Source", selecciona "main" branch
   - Presiona "Save"
   - ¡Tu sitio estará en: `https://tuusuario.github.io/simulador-fisica`!

### Opción 2: Usando Git (Desde la Terminal)

```bash
# Inicializar repositorio Git
cd C:\Users\steeven\Documents\simulador-fisica
git init

# Agregar archivos necesarios
git add index.html app.js circuit-simulator.js styles.css README.md netlify.toml

# Crear commit
git commit -m "Initial commit: SimuCircuit - Simulador de Circuitos"

# Conectar con GitHub (reemplaza con tu usuario)
git remote add origin https://github.com/TU_USUARIO/simulador-fisica.git

# Subir a GitHub
git branch -M main
git push -u origin main

# Luego activa GitHub Pages desde Settings > Pages
```

## 📱 Compatibilidad

- ✅ Chrome 90+
- ✅ Firefox 88+
- ✅ Edge 90+
- ✅ Safari 14+
- ✅ Responsive (funciona en tablets)

## 🤝 Contribuir

¿Quieres mejorar SimuCircuit? ¡Las contribuciones son bienvenidas!

1. Haz Fork del proyecto
2. Crea una rama (`git checkout -b feature/MejoraNueva`)
3. Commit tus cambios (`git commit -m 'Agregar nueva característica'`)
4. Push a la rama (`git push origin feature/MejoraNueva`)
5. Abre un Pull Request

## 📝 Licencia

MIT License - Siéntete libre de usar, modificar y distribuir este proyecto.

## 👨‍💻 Autor

Creado con ❤️ para facilitar el aprendizaje de circuitos eléctricos.

## 🐛 Reportar Problemas

¿Encontraste un bug o tienes una sugerencia? 
[Abre un issue](https://github.com/TU_USUARIO/simulador-fisica/issues)

---

**⭐ Si te gusta este proyecto, dale una estrella en GitHub!**

## ✨ Características

### Diseño Profesional
- Interfaz moderna estilo Tinkercad
- Tema oscuro optimizado para largas sesiones
- Animaciones fluidas y transiciones suaves
- Grid interactivo para posicionamiento preciso

### Componentes Disponibles
- **Fuentes de Energía**: Baterías/Fuentes de voltaje ajustables
- **Componentes Pasivos**: 
  - Resistencias (valores configurables)
  - Capacitores (capacitancia ajustable)
  - LEDs con animación de encendido
- **Conexiones**: Cables y conexión a tierra

### Funcionalidades Interactivas
- ✅ Drag & Drop de componentes desde la biblioteca
- ✅ Conexión de componentes con cables
- ✅ Edición de propiedades en tiempo real
- ✅ Simulación en tiempo real con cálculos físicos
- ✅ Animación del flujo de corriente eléctrica
- ✅ Detección automática de cortocircuitos
- ✅ Visualización de valores (voltaje, corriente, potencia)
- ✅ Zoom y navegación por el canvas
- ✅ Sistema de notificaciones

## 🚀 Cómo Usar

### 1. Abrir la Aplicación
Simplemente abre el archivo `index.html` en tu navegador web moderno (Chrome, Firefox, Edge, Safari).

### 2. Agregar Componentes
- **Método 1**: Arrastra componentes desde el panel lateral izquierdo al canvas
- **Método 2**: Haz clic en un componente y luego en el canvas

### 3. Conectar Componentes
1. Selecciona la herramienta "Conectar" (icono de cable) en la barra superior
2. Haz clic en el primer componente (origen)
3. Haz clic en el segundo componente (destino)
4. Se creará un cable entre ambos

### 4. Editar Propiedades
- **Método 1**: Selecciona un componente y edita sus valores en el panel derecho
- **Método 2**: Doble clic sobre un componente para configuración rápida

### 5. Simular el Circuito
1. Haz clic en el botón **"Simular"** (botón verde con play)
2. El simulador analizará tu circuito:
   - ✅ Verificará que sea válido
   - ⚠️ Detectará cortocircuitos
   - 📊 Calculará voltajes y corrientes
   - ⚡ Mostrará animaciones de flujo de corriente

### 6. Ver Resultados
El panel derecho mostrará:
- Corriente total del circuito (mA)
- Potencia total consumida (W)
- Resistencia equivalente (Ω)
- Valores individuales por componente

## 🎮 Herramientas y Controles

### Barra de Herramientas
- **Seleccionar** (cursor): Mover y seleccionar componentes
- **Conectar** (cable): Crear conexiones entre componentes
- **Eliminar** (papelera): Borrar componentes
- **Zoom +/-**: Acercar o alejar la vista
- **Limpiar**: Borrar todo el circuito
- **Simular**: Ejecutar la simulación

### Atajos de Teclado
- **Scroll del ratón**: Zoom in/out
- **Clic izquierdo**: Seleccionar/Mover
- **Doble clic**: Editar propiedades
- **Arrastrar**: Mover componentes

## 📚 Ejemplos de Circuitos

### Circuito Básico LED
1. Agregar una **Batería** (5V)
2. Agregar una **Resistencia** (220Ω)
3. Agregar un **LED**
4. Agregar **Tierra**
5. Conectar: Batería(+) → Resistencia → LED → Tierra
6. Simular y observar el LED encenderse

### Circuito Serie de Resistencias
1. Agregar una **Batería** (9V)
2. Agregar 3 **Resistencias** (100Ω, 200Ω, 300Ω)
3. Agregar **Tierra**
4. Conectar todas en serie
5. Verificar que la resistencia total sea 600Ω

### Capacitor en Circuito DC
1. Agregar una **Batería** (5V)
2. Agregar un **Capacitor** (100μF)
3. Agregar **Resistencia** (1kΩ)
4. Agregar **Tierra**
5. Observar la energía almacenada en el capacitor

## ⚠️ Detección de Errores

El simulador detecta automáticamente:

### Errores Críticos
- ❌ **Sin fuente de voltaje**: Necesitas al menos una batería
- ❌ **Sin tierra**: Requiere conexión a tierra para referencia
- ❌ **Cortocircuito**: Conexión directa entre polos de batería sin resistencia

### Advertencias
- ⚠️ **Componentes desconectados**: Componentes sin conexión al circuito principal
- ⚠️ **Corriente alta**: Valores que podrían dañar componentes reales

## 🔬 Física y Cálculos

### Ley de Ohm
```
V = I × R
I = V / R
R = V / I

Donde:
V = Voltaje (Volts)
I = Corriente (Amperes)
R = Resistencia (Ohms)
```

### Potencia Eléctrica
```
P = V × I
P = I² × R
P = V² / R

Donde:
P = Potencia (Watts)
```

### Energía en Capacitores
```
E = ½ × C × V²

Donde:
E = Energía (Joules)
C = Capacitancia (Farads)
V = Voltaje (Volts)
```

## 🎨 Personalización

### Valores Típicos de Componentes

**Resistencias**:
- LEDs: 220Ω - 1kΩ
- Pull-up/down: 10kΩ
- Limitadoras: 100Ω - 1kΩ

**Capacitores**:
- Desacoplo: 0.1μF - 10μF
- Filtrado: 100μF - 1000μF
- Temporización: 1μF - 100μF

**Baterías**:
- AAA/AA: 1.5V
- USB: 5V
- Batería 9V: 9V
- Arduino: 5V o 3.3V

## 🐛 Solución de Problemas

**La simulación no funciona**:
- Verifica que todos los componentes estén conectados
- Asegúrate de tener una batería y tierra
- Revisa que no haya cortocircuitos

**Los valores parecen incorrectos**:
- Verifica los valores de tus componentes
- Asegúrate de usar unidades correctas
- Revisa las conexiones del circuito

**Las animaciones no se ven**:
- Actualiza tu navegador
- Verifica que la simulación esté en ejecución
- Comprueba que haya corriente circulando

## 🚀 Tecnologías Utilizadas

- **HTML5 Canvas**: Renderizado de gráficos
- **CSS3**: Diseño y animaciones
- **JavaScript (Vanilla)**: Lógica y simulación
- **Física**: Implementación de leyes de Ohm y Kirchhoff

## 📝 Notas del Desarrollador

Este simulador es una herramienta educativa diseñada para aprender sobre circuitos eléctricos. Los cálculos son aproximaciones y simplifican la realidad para facilitar el aprendizaje.

**Limitaciones actuales**:
- Solo análisis DC (corriente continua)
- Circuitos simples serie/paralelo
- Componentes ideales (sin tolerancias)
- Sin análisis transitorio en capacitores

**Futuras mejoras**:
- Análisis AC
- Inductores y transformadores
- Osciloscopio virtual
- Exportar/Importar circuitos
- Más tipos de componentes

## 📄 Licencia

Este proyecto es de código abierto para fines educativos.

## 👨‍💻 Contribuciones

¡Las contribuciones son bienvenidas! Si encuentras bugs o tienes ideas para mejoras, siéntete libre de contribuir.

---

**¡Disfruta construyendo circuitos! ⚡🔌💡**

