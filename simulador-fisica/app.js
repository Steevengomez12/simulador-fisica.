// =====================================================
// Application Main - UI and Interaction Logic
// =====================================================

let canvas, gridCanvas, ctx, gridCtx;
let simulator;
let selectedComponent = null;
let selectedTool = 'select';
let isDragging = false;
let dragStart = { x: 0, y: 0 };
let connectionStart = null;
let tempWireEnd = null;
let hoveredTerminal = null;
let zoom = 1;
let pan = { x: 0, y: 0 };
let simulationResults = null;
let animationFrameId = null;
let explosions = []; // Array para manejar explosiones activas
let lastFrameTime = Date.now();
let selectedWire = null; // Cable seleccionado para arrastrar
let selectedWireEndpoint = null; // 'from' o 'to'

// ===== INICIALIZACIÓN =====

document.addEventListener('DOMContentLoaded', () => {
    initializeCanvas();
    initializeSimulator();
    initializeEventListeners();
    initializeComponentLibrary();
    drawGrid();
    requestAnimationFrame(renderLoop);
});

function initializeCanvas() {
    canvas = document.getElementById('circuitCanvas');
    gridCanvas = document.getElementById('gridCanvas');
    ctx = canvas.getContext('2d');
    gridCtx = gridCanvas.getContext('2d');

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
}

function resizeCanvas() {
    const wrapper = document.querySelector('.canvas-wrapper');
    canvas.width = wrapper.clientWidth;
    canvas.height = wrapper.clientHeight;
    gridCanvas.width = wrapper.clientWidth;
    gridCanvas.height = wrapper.clientHeight;
    drawGrid();
}

function initializeSimulator() {
    simulator = new CircuitSimulator();
}

// ===== EVENT LISTENERS =====

function initializeEventListeners() {
    // Herramientas
    document.querySelectorAll('.tool-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const tool = e.currentTarget.dataset.tool;
            if (tool) {
                document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
                e.currentTarget.classList.add('active');
                selectedTool = tool;

                // Cambiar cursor según herramienta
                if (tool === 'select') {
                    canvas.style.cursor = 'default';
                } else if (tool === 'delete') {
                    canvas.style.cursor = 'not-allowed';
                } else if (tool === 'rotate') {
                    canvas.style.cursor = 'grab';
                }

                // Cancelar cualquier conexión en progreso si cambiamos de herramienta
                if (tool !== 'select') {
                    connectionStart = null;
                    tempWireEnd = null;
                }
            }
        });
    });

    // Botones principales
    document.getElementById('exampleSelect').addEventListener('change', (e) => {
        const example = e.target.value;
        if (example) {
            loadCircuitExample(example);
            e.target.value = ''; // Reset selector
        }
    });
    document.getElementById('simulateBtn').addEventListener('click', runSimulation);
    document.getElementById('stopBtn').addEventListener('click', stopSimulation);
    document.getElementById('clearBtn').addEventListener('click', clearCircuit);
    document.getElementById('zoomIn').addEventListener('click', () => adjustZoom(1.2));
    document.getElementById('zoomOut').addEventListener('click', () => adjustZoom(0.8));
    document.getElementById('zoomReset').addEventListener('click', resetZoom);

    // Atajos de teclado
    document.addEventListener('keydown', handleKeyboard);

    // Canvas interacciones
    canvas.addEventListener('mousedown', handleMouseDown);
    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('mouseup', handleMouseUp);
    canvas.addEventListener('dblclick', handleDoubleClick);
    canvas.addEventListener('wheel', handleWheel, { passive: false });

    // Modal
    document.getElementById('modalClose').addEventListener('click', closeModal);
    document.getElementById('modalCancel').addEventListener('click', closeModal);
    document.getElementById('modalSave').addEventListener('click', saveComponentProperties);
}

function initializeComponentLibrary() {
    document.querySelectorAll('.component-item').forEach(item => {
        item.addEventListener('dragstart', handleDragStart);
        item.addEventListener('dragend', handleDragEnd);
    });

    canvas.addEventListener('dragover', handleDragOver);
    canvas.addEventListener('drop', handleDrop);
}

// ===== DRAG AND DROP =====

let draggedComponentType = null;

function handleDragStart(e) {
    draggedComponentType = e.currentTarget.dataset.type;
    e.currentTarget.style.opacity = '0.5';
}

function handleDragEnd(e) {
    e.currentTarget.style.opacity = '1';
}

function handleDragOver(e) {
    e.preventDefault();
}

function handleDrop(e) {
    e.preventDefault();
    if (!draggedComponentType) return;

    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left - pan.x) / zoom;
    const y = (e.clientY - rect.top - pan.y) / zoom;

    addComponentToCanvas(draggedComponentType, x, y);
    draggedComponentType = null;
}

// ===== COMPONENTES =====

function addComponentToCanvas(type, x, y) {
    const component = createComponent(type, x, y);
    simulator.addComponent(component);

    // Si es hélice o motor, intentar enganchar automáticamente si hay componente compatible cerca
    if (component.type === 'propeller') {
        attachPropellerIfNearMotor(component);
    } else if (component.type === 'motor') {
        attachNearbyPropellerToMotor(component);
    }

    showNotification(`${getComponentName(type)} agregado`, 'success');
    render();
}

// Intentar enganchar una hélice al motor más cercano si está dentro de umbral
function attachPropellerIfNearMotor(prop) {
    if (!prop || prop.type !== 'propeller') return;
    const threshold = 60;
    let nearest = null;
    let nearestDist = Infinity;
    simulator.components.forEach(c => {
        if (c.type === 'motor') {
            const dx = c.x - prop.x;
            const dy = c.y - prop.y;
            const d = Math.sqrt(dx*dx + dy*dy);
            if (d < nearestDist) {
                nearestDist = d;
                nearest = c;
            }
        }
    });
    if (nearest && nearestDist <= threshold) {
        // Snap la hélice al motor (posicionar encima del eje)
        prop.attachedToMotorId = nearest.id;
        prop.x = nearest.x;
        prop.y = nearest.y - 10; // ajustar un poco arriba
        showNotification('Hélice conectada al motor automáticamente', 'success');
    } else {
        // Si estaba previamente conectada pero ahora lejos, quitar adjunto
        if (prop.attachedToMotorId) {
            delete prop.attachedToMotorId;
            showNotification('Hélice desenganchada del motor (fuera de rango)', 'info');
        }
    }
}

// Cuando se coloca un motor, enganchar la hélice más cercana si existe
function attachNearbyPropellerToMotor(motor) {
    if (!motor || motor.type !== 'motor') return;
    const threshold = 60;
    let nearest = null;
    let nearestDist = Infinity;
    simulator.components.forEach(c => {
        if (c.type === 'propeller') {
            const dx = c.x - motor.x;
            const dy = c.y - motor.y;
            const d = Math.sqrt(dx*dx + dy*dy);
            if (d < nearestDist) {
                nearestDist = d;
                nearest = c;
            }
        }
    });
    if (nearest && nearestDist <= threshold) {
        nearest.attachedToMotorId = motor.id;
        // Snap hélice al eje
        nearest.x = motor.x;
        nearest.y = motor.y - 10;
        showNotification('Hélice existente conectada al nuevo motor', 'success');
    }
}

function createComponent(type, x, y) {
    const baseComponent = {
        type: type,
        x: x,
        y: y,
        rotation: 0
    };

    switch(type) {
        case 'battery':
            return { ...baseComponent, voltage: 5, name: 'Batería 5V' };
        case 'battery9v':
            return { ...baseComponent, voltage: 9, name: 'Batería 9V' };
        case 'resistor':
            // Asignar resistencia por defecto y calcular bandas de color
            const defaultR = 100;
            return { ...baseComponent, resistance: defaultR, bands: computeResistorBands(defaultR), name: 'Resistencia' };
        case 'capacitor':
            return { ...baseComponent, capacitance: 100, name: 'Capacitor' };
        case 'led':
            return { ...baseComponent, color: '#F44336', isOn: false, name: 'LED' };
        case 'bulb':
            return { ...baseComponent, isOn: false, brightness: 0, name: 'Bombilla' };
        case 'motor':
            return { ...baseComponent, isRunning: false, speed: 0, name: 'Mini Motor' };
        case 'propeller':
            return { ...baseComponent, isSpinning: false, rotationSpeed: 0, propellerRotation: 0, name: 'Hélice' };
        case 'switch':
            return { ...baseComponent, isOpen: false, name: 'Interruptor' };
        case 'ground':
            return { ...baseComponent, name: 'Tierra' };
        case 'wire':
            return { ...baseComponent, name: 'Cable' };
        default:
            return baseComponent;
    }
}

function getComponentName(type) {
    const names = {
        battery: 'Batería 5V',
        battery9v: 'Batería 9V',
        resistor: 'Resistencia',
        capacitor: 'Capacitor',
        led: 'LED',
        bulb: 'Bombilla',
        motor: 'Mini Motor',
        propeller: 'Hélice',
        switch: 'Interruptor',
        ground: 'Tierra',
        wire: 'Cable'
    };
    return names[type] || type;
}

// ===== MOUSE EVENTS =====

// Función para detectar si un clic está cerca de un terminal
function getTerminalAt(x, y, tolerance = 15) {
    for (let component of simulator.components) {
        if (component.type === 'ground') continue;

        // Calcular posiciones de los terminales según el tipo de componente
        let terminals = [];
        const rotation = component.rotation || 0;

        // Función auxiliar para rotar un punto
        const rotatePoint = (px, py) => {
            const cos = Math.cos(rotation);
            const sin = Math.sin(rotation);
            return {
                x: component.x + (px * cos - py * sin),
                y: component.y + (px * sin + py * cos)
            };
        };

        switch(component.type) {
            case 'battery':
                const batPos = rotatePoint(-20, -12);
                const batNeg = rotatePoint(20, -2);
                terminals = [
                    { x: batPos.x, y: batPos.y, terminal: 'positive', label: '+' },
                    { x: batNeg.x, y: batNeg.y, terminal: 'negative', label: '-' }
                ];
                break;
            case 'battery9v':
                const bat9Pos = rotatePoint(-24, -12);
                const bat9Neg = rotatePoint(24, -2);
                terminals = [
                    { x: bat9Pos.x, y: bat9Pos.y, terminal: 'positive', label: '+' },
                    { x: bat9Neg.x, y: bat9Neg.y, terminal: 'negative', label: '-' }
                ];
                break;
            case 'resistor':
                const resA = rotatePoint(-35, 0);
                const resB = rotatePoint(35, 0);
                terminals = [
                    { x: resA.x, y: resA.y, terminal: 'A', label: 'A' },
                    { x: resB.x, y: resB.y, terminal: 'B', label: 'B' }
                ];
                break;
            case 'capacitor':
                const capA = rotatePoint(-25, 0);
                const capB = rotatePoint(25, 0);
                terminals = [
                    { x: capA.x, y: capA.y, terminal: 'A', label: '+' },
                    { x: capB.x, y: capB.y, terminal: 'B', label: '-' }
                ];
                break;
            case 'led':
                const ledAnode = rotatePoint(0, -25);
                const ledCathode = rotatePoint(0, 25);
                terminals = [
                    { x: ledAnode.x, y: ledAnode.y, terminal: 'anode', label: '+' },
                    { x: ledCathode.x, y: ledCathode.y, terminal: 'cathode', label: '-' }
                ];
                break;
            case 'bulb':
                const bulbA = rotatePoint(-25, 0);
                const bulbB = rotatePoint(25, 0);
                terminals = [
                    { x: bulbA.x, y: bulbA.y, terminal: 'A', label: 'A' },
                    { x: bulbB.x, y: bulbB.y, terminal: 'B', label: 'B' }
                ];
                break;
            case 'motor':
                const motorPos = rotatePoint(-15, -30);
                const motorNeg = rotatePoint(-15, 30);
                terminals = [
                    { x: motorPos.x, y: motorPos.y, terminal: 'positive', label: '+' },
                    { x: motorNeg.x, y: motorNeg.y, terminal: 'negative', label: '-' }
                ];
                break;
            case 'propeller':
                const propConn = rotatePoint(0, -35);
                terminals = [
                    { x: propConn.x, y: propConn.y, terminal: 'motor', label: 'M' }
                ];
                break;
            case 'switch':
                const swA = rotatePoint(-25, 0);
                const swB = rotatePoint(25, 0);
                terminals = [
                    { x: swA.x, y: swA.y, terminal: 'A', label: 'A' },
                    { x: swB.x, y: swB.y, terminal: 'B', label: 'B' }
                ];
                break;
            case 'ground':
                const gnd = rotatePoint(0, -20);
                terminals = [
                    { x: gnd.x, y: gnd.y, terminal: 'ground', label: 'GND' }
                ];
                break;
        }

        for (let term of terminals) {
            const dx = term.x - x;
            const dy = term.y - y;
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance < tolerance) {
                return {
                    component: component,
                    terminal: term.terminal,
                    x: term.x,
                    y: term.y,
                    label: term.label
                };
            }
        }
    }
    return null;
}

function handleMouseDown(e) {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left - pan.x) / zoom;
    const y = (e.clientY - rect.top - pan.y) / zoom;

    if (selectedTool === 'select') {
        // Primero verificar si hicimos clic en un extremo libre de cable
        const wireEndpoint = getWireEndpointAt(x, y);

        if (wireEndpoint && !connectionStart) {
            // Iniciar arrastre de extremo de cable
            isDragging = true;
            selectedWire = wireEndpoint.wire;
            selectedWireEndpoint = wireEndpoint.endpoint;
            showNotification('Arrastra el extremo del cable', 'info');
            return;
        }

        // Verificar si hicimos clic en un terminal
        const terminal = getTerminalAt(x, y);

        if (terminal) {
            // Iniciar conexión de cable desde terminal
            if (!connectionStart) {
                connectionStart = {
                    componentId: terminal.component.id,
                    terminal: terminal.terminal,
                    x: terminal.x,
                    y: terminal.y,
                    component: terminal.component,
                    isTerminal: true
                };
                tempWireEnd = { x: x, y: y };
                showNotification('Haz clic donde quieras terminar el cable', 'info');
            } else {
                // Completar conexión en terminal
                if (connectionStart.componentId !== terminal.component.id) {
                    simulator.addWire(
                        connectionStart,
                        {
                            componentId: terminal.component.id,
                            terminal: terminal.terminal,
                            x: terminal.x,
                            y: terminal.y,
                            component: terminal.component,
                            isTerminal: true
                        }
                    );
                    showNotification('Cable conectado correctamente', 'success');
                } else {
                    showNotification('No puedes conectar un componente consigo mismo', 'warning');
                }
                connectionStart = null;
                tempWireEnd = null;
            }
        } else if (connectionStart) {
            // Si ya hay una conexión iniciada, completar en cualquier punto
            simulator.addWire(
                connectionStart,
                {
                    componentId: null,
                    terminal: null,
                    x: x,
                    y: y,
                    component: null,
                    isTerminal: false
                }
            );
            showNotification('Cable colocado en punto libre', 'success');
            connectionStart = null;
            tempWireEnd = null;
        } else {
            // Si no hay conexión, intentar seleccionar componente o iniciar cable libre
            const component = simulator.getComponentAt(x, y);

            // Verificar si clickeamos en un cable existente para iniciar desde ahí
            const wire = getWireAt(x, y);

            if (wire) {
                // Iniciar nueva conexión desde un punto del cable
                connectionStart = {
                    componentId: null,
                    terminal: null,
                    x: x,
                    y: y,
                    component: null,
                    isTerminal: false,
                    fromWire: wire.id
                };
                tempWireEnd = { x: x, y: y };
                showNotification('Arrastra para crear derivación desde el cable', 'info');
            } else if (component) {
                selectedComponent = component;
                isDragging = true;
                dragStart = { x: x - component.x, y: y - component.y };
                updatePropertiesPanel();
            } else {
                // Clic en espacio vacío - iniciar cable libre
                connectionStart = {
                    componentId: null,
                    terminal: null,
                    x: x,
                    y: y,
                    component: null,
                    isTerminal: false
                };
                tempWireEnd = { x: x, y: y };
                showNotification('Arrastra para colocar cable libre', 'info');
            }
        }
    } else if (selectedTool === 'rotate') {
        // Herramienta de rotación
        const component = simulator.getComponentAt(x, y);
        if (component) {
            // Rotar 90 grados (π/2 radianes)
            component.rotation = (component.rotation || 0) + Math.PI / 2;
            // Normalizar entre 0 y 2π
            if (component.rotation >= Math.PI * 2) {
                component.rotation = 0;
            }
            selectedComponent = component;
            updatePropertiesPanel();
            showNotification(`Componente rotado ${Math.round((component.rotation * 180 / Math.PI))}°`, 'info');
            render();
        } else {
            showNotification('Selecciona un componente para rotar', 'warning');
        }
    } else if (selectedTool === 'delete') {
        const component = simulator.getComponentAt(x, y);
        if (component) {
            simulator.removeComponent(component.id);
            showNotification('Componente eliminado', 'info');
            selectedComponent = null;
            updatePropertiesPanel();
        } else {
            // Ver si clickeamos cerca de un cable
            const wire = getWireAt(x, y);
            if (wire) {
                simulator.removeWire(wire.id);
                showNotification('Cable eliminado', 'info');
            }
        }
    }

    render();
}

// Función para detectar clic en un cable
function getWireAt(x, y, tolerance = 10) {
    for (let wire of simulator.wires) {
        // Calcular distancia del punto a la línea
        const dx = wire.to.x - wire.from.x;
        const dy = wire.to.y - wire.from.y;
        const length = Math.sqrt(dx * dx + dy * dy);

        if (length === 0) continue;

        const t = Math.max(0, Math.min(1, ((x - wire.from.x) * dx + (y - wire.from.y) * dy) / (length * length)));
        const projX = wire.from.x + t * dx;
        const projY = wire.from.y + t * dy;

        const distX = x - projX;
        const distY = y - projY;
        const distance = Math.sqrt(distX * distX + distY * distY);

        if (distance < tolerance) {
            return wire;
        }
    }
    return null;
}

// Función para detectar clic en extremo de cable (para mover puntos libres)
function getWireEndpointAt(x, y, tolerance = 15) {
    for (let wire of simulator.wires) {
        // Verificar extremo "from"
        if (!wire.from.isTerminal) {
            const distFrom = Math.sqrt(
                Math.pow(wire.from.x - x, 2) +
                Math.pow(wire.from.y - y, 2)
            );
            if (distFrom < tolerance) {
                return { wire: wire, endpoint: 'from' };
            }
        }

        // Verificar extremo "to"
        if (!wire.to.isTerminal) {
            const distTo = Math.sqrt(
                Math.pow(wire.to.x - x, 2) +
                Math.pow(wire.to.y - y, 2)
            );
            if (distTo < tolerance) {
                return { wire: wire, endpoint: 'to' };
            }
        }
    }
    return null;
}

function handleMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left - pan.x) / zoom;
    const y = (e.clientY - rect.top - pan.y) / zoom;

    // Actualizar posición del cursor
    document.getElementById('cursorPos').textContent = `X: ${Math.round(x)}, Y: ${Math.round(y)}`;

    // Detectar terminal bajo el cursor
    hoveredTerminal = getTerminalAt(x, y);

    // Arrastrar extremo de cable
    if (isDragging && selectedWire && selectedWireEndpoint && !selectedComponent && !connectionStart) {
        if (selectedWireEndpoint === 'from') {
            selectedWire.from.x = x;
            selectedWire.from.y = y;
        } else {
            selectedWire.to.x = x;
            selectedWire.to.y = y;
        }
        render();
        return;
    }

    // Arrastrar componente
    if (isDragging && selectedComponent && !connectionStart) {
        selectedComponent.x = x - dragStart.x;
        selectedComponent.y = y - dragStart.y;
    }

    if (connectionStart) {
        tempWireEnd = { x: x, y: y };
        // Cambiar cursor cuando estamos conectando
        canvas.style.cursor = 'crosshair';
    } else if (hoveredTerminal) {
        canvas.style.cursor = 'pointer';
    } else {
        // Verificar si estamos sobre un extremo de cable libre
        const wireEndpoint = getWireEndpointAt(x, y);
        if (wireEndpoint) {
            canvas.style.cursor = 'move';
        } else {
            // Verificar si estamos sobre un interruptor durante la simulación
            const component = simulator.getComponentAt(x, y);
            if (component && component.type === 'switch' && simulator.simulationRunning) {
                canvas.style.cursor = 'pointer';
            } else if (selectedTool === 'select') {
                canvas.style.cursor = 'default';
            } else if (selectedTool === 'delete') {
                canvas.style.cursor = 'not-allowed';
            }
        }
    }

    render();
}

function handleMouseUp(e) {
    isDragging = false;
    selectedWire = null;
    selectedWireEndpoint = null;

    // Si soltamos un componente movido, intentar enganchar/desenganchar hélice/motor
    if (selectedComponent) {
        if (selectedComponent.type === 'propeller') {
            attachPropellerIfNearMotor(selectedComponent);
        } else if (selectedComponent.type === 'motor') {
            attachNearbyPropellerToMotor(selectedComponent);
        }
    }
}

// ===== TECLADO =====

function handleKeyboard(e) {
    // Ignorar si estamos escribiendo en un input
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') {
        return;
    }

    switch(e.key.toLowerCase()) {
        case 'r':
            // Tecla R: Rotar componente seleccionado
            if (selectedComponent) {
                selectedComponent.rotation = (selectedComponent.rotation || 0) + Math.PI / 2;
                if (selectedComponent.rotation >= Math.PI * 2) {
                    selectedComponent.rotation = 0;
                }
                showNotification(`Componente rotado ${Math.round((selectedComponent.rotation * 180 / Math.PI))}°`, 'info');
                render();
            }
            break;

        case 'delete':
        case 'backspace':
            // Tecla Delete/Backspace: Eliminar componente seleccionado
            if (selectedComponent) {
                e.preventDefault();
                simulator.removeComponent(selectedComponent.id);
                showNotification('Componente eliminado', 'info');
                selectedComponent = null;
                updatePropertiesPanel();
                render();
            }
            break;

        case '+':
        case '=':
            // Tecla +: Acercar zoom
            e.preventDefault();
            adjustZoom(1.2);
            break;

        case '-':
        case '_':
            // Tecla -: Alejar zoom
            e.preventDefault();
            adjustZoom(0.8);
            break;

        case '0':
            // Tecla 0: Restablecer zoom
            e.preventDefault();
            resetZoom();
            break;

        case 'escape':
            // Tecla ESC: Cancelar conexión o deseleccionar
            if (connectionStart) {
                connectionStart = null;
                tempWireEnd = null;
                showNotification('Conexión cancelada', 'info');
                render();
            } else if (selectedComponent) {
                selectedComponent = null;
                updatePropertiesPanel();
                render();
            }
            break;
    }
}

function handleDoubleClick(e) {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left - pan.x) / zoom;
    const y = (e.clientY - rect.top - pan.y) / zoom;

    const component = simulator.getComponentAt(x, y);
    if (component) {
        // Si es un interruptor, alternar su estado (incluso durante simulación)
        if (component.type === 'switch') {
            component.isOpen = !component.isOpen;
            showNotification(`Interruptor ${component.isOpen ? 'abierto' : 'cerrado'}`, 'info');

            // Si hay simulación activa, recalcular inmediatamente
            if (simulator.simulationRunning) {
                const results = simulator.analyzeCircuit();
                simulationResults = results;
                displaySimulationResults(results);
            }

            // Actualizar panel si está seleccionado
            if (selectedComponent && selectedComponent.id === component.id) {
                updatePropertiesPanel();
            }

            render();
        } else {
            selectedComponent = component;
            showComponentModal(component);
        }
    }
}

function handleWheel(e) {
    e.preventDefault();

    // Obtener posición del mouse antes del zoom
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    // Posición del mundo antes del zoom
    const worldX = (mouseX - pan.x) / zoom;
    const worldY = (mouseY - pan.y) / zoom;

    // Calcular nuevo zoom (más suave y preciso)
    const zoomIntensity = 0.1;
    const delta = e.deltaY > 0 ? -zoomIntensity : zoomIntensity;
    const newZoom = zoom * (1 + delta);

    // Limitar zoom entre 0.25x y 4x
    const clampedZoom = Math.max(0.25, Math.min(newZoom, 4));

    // Ajustar pan para mantener el punto bajo el cursor
    pan.x = mouseX - worldX * clampedZoom;
    pan.y = mouseY - worldY * clampedZoom;

    zoom = clampedZoom;

    // Actualizar UI
    document.getElementById('zoomLevel').textContent = `Zoom: ${Math.round(zoom * 100)}%`;
    render();
}

// ===== ZOOM Y PAN =====

function adjustZoom(factor) {
    // Zoom centrado en el centro del canvas
    const rect = canvas.getBoundingClientRect();
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    // Posición del mundo en el centro
    const worldX = (centerX - pan.x) / zoom;
    const worldY = (centerY - pan.y) / zoom;

    // Nuevo zoom
    const newZoom = zoom * factor;
    zoom = Math.max(0.25, Math.min(newZoom, 4));

    // Ajustar pan para mantener el centro
    pan.x = centerX - worldX * zoom;
    pan.y = centerY - worldY * zoom;

    document.getElementById('zoomLevel').textContent = `Zoom: ${Math.round(zoom * 100)}%`;
    render();
}

function resetZoom() {
    zoom = 1;
    pan.x = 0;
    pan.y = 0;
    document.getElementById('zoomLevel').textContent = `Zoom: 100%`;
    showNotification('Zoom restablecido', 'info');
    render();
}

// ===== RENDERIZADO =====

function drawGrid() {
    gridCtx.clearRect(0, 0, gridCanvas.width, gridCanvas.height);
    gridCtx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    gridCtx.lineWidth = 1;

    const gridSize = 20;

    for (let x = 0; x < gridCanvas.width; x += gridSize) {
        gridCtx.beginPath();
        gridCtx.moveTo(x, 0);
        gridCtx.lineTo(x, gridCanvas.height);
        gridCtx.stroke();
    }

    for (let y = 0; y < gridCanvas.height; y += gridSize) {
        gridCtx.beginPath();
        gridCtx.moveTo(0, y);
        gridCtx.lineTo(gridCanvas.width, y);
        gridCtx.stroke();
    }
}

function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.setTransform(zoom, 0, 0, zoom, pan.x, pan.y);

    // Dibujar cables
    simulator.wires.forEach(wire => drawWire(wire));

    // Dibujar cable temporal si estamos conectando
    if (connectionStart && tempWireEnd) {
        ctx.beginPath();
        ctx.moveTo(connectionStart.x, connectionStart.y);
        ctx.lineTo(tempWireEnd.x, tempWireEnd.y);
        ctx.strokeStyle = '#FFD700';
        ctx.lineWidth = 4;
        ctx.setLineDash([10, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
    }

    // Dibujar componentes
    simulator.components.forEach(component => {
        drawComponent(component);

        // Resaltar si está seleccionado
        if (selectedComponent && component.id === selectedComponent.id) {
            ctx.beginPath();
            ctx.arc(component.x, component.y, 35, 0, Math.PI * 2);
            ctx.strokeStyle = '#4CAF50';
            ctx.lineWidth = 3;
            ctx.stroke();
        }
    });

    // Dibujar terminales visibles en todos los componentes
    simulator.components.forEach(component => {
        drawComponentTerminals(component);
    });

    ctx.restore();
}

function drawComponent(component) {
    ctx.save();
    ctx.translate(component.x, component.y);
    ctx.rotate(component.rotation || 0);

    switch(component.type) {
        case 'battery':
        case 'battery9v':
            drawBattery(component);
            break;
        case 'resistor':
            drawResistor(component);
            break;
        case 'capacitor':
            drawCapacitor(component);
            break;
        case 'led':
            drawLED(component);
            break;
        case 'bulb':
            drawBulb(component);
            break;
        case 'motor':
            drawMotor(component);
            break;
        case 'propeller':
            drawPropeller(component);
            break;
        case 'switch':
            drawSwitch(component);
            break;
        case 'ground':
            drawGround(component);
            break;
    }

    ctx.restore();

    // Dibujar etiqueta con valores
    if (simulationResults && simulationResults.voltages[component.id]) {
        drawComponentLabel(component, simulationResults);
    }
}

function drawBattery(component) {
    // Determinar si es batería 9V (más grande)
    const is9V = component.type === 'battery9v';
    const scale = is9V ? 1.2 : 1;

    // Polo positivo
    ctx.fillStyle = '#4CAF50';
    ctx.fillRect(-20 * scale, -15, 40 * scale, 6);

    // Polo negativo
    ctx.fillStyle = '#888';
    ctx.fillRect(-15 * scale, -5, 30 * scale, 6);

    // Símbolo +/-
    ctx.fillStyle = '#e0e0e0';
    ctx.font = `${16 * scale}px Arial`;
    ctx.textAlign = 'center';
    ctx.fillText('+', -25 * scale, 0);
    ctx.fillText('-', 25 * scale, 0);

    // Mostrar voltaje
    ctx.fillStyle = '#FFD700';
    ctx.font = `bold ${10}px Arial`;
    ctx.fillText(`${component.voltage}V`, 0, 15);

    // Terminales
    ctx.fillStyle = '#FFD700';
    ctx.beginPath();
    ctx.arc(-20 * scale, -12, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(20 * scale, -2, 4, 0, Math.PI * 2);
    ctx.fill();
}

function drawResistor(component) {
    // Cuerpo
    ctx.fillStyle = '#FF9800';
    ctx.fillRect(-25, -8, 50, 16);

    // Dibujar bandas según el arreglo component.bands si existe
    const bandPositions = [-15, -5, 5, 15];
    const bandWidth = 3;

    const bands = component.bands && component.bands.length === 4 ? component.bands : ['#8B4513','#8B4513','#8B4513','#C0C0C0'];

    for (let i = 0; i < bands.length; i++) {
        ctx.fillStyle = bands[i];
        ctx.fillRect(bandPositions[i], -8, bandWidth, 16);
    }

    // Terminales
    ctx.strokeStyle = '#C0C0C0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-25, 0);
    ctx.lineTo(-35, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(25, 0);
    ctx.lineTo(35, 0);
    ctx.stroke();
}

function drawCapacitor(component) {
    // Placas
    ctx.strokeStyle = '#2196F3';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-5, -20);
    ctx.lineTo(-5, 20);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(5, -20);
    ctx.lineTo(5, 20);
    ctx.stroke();

    // Terminales
    ctx.strokeStyle = '#C0C0C0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.lineTo(-25, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(5, 0);
    ctx.lineTo(25, 0);
    ctx.stroke();

    // Símbolo +
    ctx.fillStyle = '#2196F3';
    ctx.font = '14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('+', -15, -25);
}

function drawLED(component) {
    // Cuerpo del LED (mostrar siempre el color seleccionado, atenuado si está apagado)
    const baseColor = component.color || '#F44336';
    // Si está encendido mostramos color pleno, si no mostramos versión tenue
    const fillStyle = component.isOn ? hexToRGBA(baseColor, 1) : hexToRGBA(baseColor, 0.25);

    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fillStyle = fillStyle;
    ctx.fill();
    ctx.strokeStyle = '#666';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Efecto de brillo si está encendido
    if (component.isOn) {
        const time = Date.now() / 1000;
        const pulse = 0.7 + Math.sin(time * 3) * 0.3;
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.fillStyle = hexToRGBA(baseColor, pulse * 0.3);
        ctx.shadowBlur = 20;
        ctx.shadowColor = baseColor;
        ctx.fill();
        ctx.shadowBlur = 0;
    } else {
        // Pequeño reflejo cuando está apagado
        ctx.beginPath();
        ctx.arc(-4, -4, 3, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fill();
    }

    // Terminales
    ctx.strokeStyle = '#C0C0C0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(0, -25);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.lineTo(0, 25);
    ctx.stroke();
}

function drawGround(component) {
    ctx.strokeStyle = '#888';
    ctx.lineWidth = 3;

    // Línea vertical
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(0, 0);
    ctx.stroke();

    // Líneas horizontales
    ctx.beginPath();
    ctx.moveTo(-15, 0);
    ctx.lineTo(15, 0);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-10, 5);
    ctx.lineTo(10, 5);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-5, 10);
    ctx.lineTo(5, 10);
    ctx.stroke();
}

function drawBulb(component) {
    // Bulbo/bombilla
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);

    // Color según estado y brillo
    if (component.isOn && component.brightness > 0) {
        const brightness = Math.max(0.3, component.brightness); // Mínimo 30% cuando está encendida
        const yellow = Math.floor(255 * brightness);
        ctx.fillStyle = `rgb(255, ${yellow}, 0)`;

        // Efecto de resplandor proporcional al brillo
        ctx.shadowBlur = 25 * brightness;
        ctx.shadowColor = '#FFA500';
    } else {
        // Apagada - gris oscuro
        ctx.fillStyle = '#2a2a2a';
    }

    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#666';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Filamento interior
    if (component.isOn && component.brightness > 0) {
        const brightness = component.brightness;
        ctx.strokeStyle = brightness > 0.5 ? '#FFD700' : '#AA8800';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-6, -3);
        ctx.bezierCurveTo(-3, 0, 3, 0, 6, -3);
        ctx.moveTo(-6, 3);
        ctx.bezierCurveTo(-3, 0, 3, 0, 6, 3);
        ctx.stroke();
    } else {
        // Filamento apagado visible
        ctx.strokeStyle = '#444';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-6, -3);
        ctx.bezierCurveTo(-3, 0, 3, 0, 6, -3);
        ctx.moveTo(-6, 3);
        ctx.bezierCurveTo(-3, 0, 3, 0, 6, 3);
        ctx.stroke();
    }

    // Base de la bombilla
    ctx.fillStyle = '#888';
    ctx.fillRect(-8, 15, 16, 8);
    ctx.fillRect(-6, 23, 12, 3);

    // Terminales
    ctx.strokeStyle = '#C0C0C0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-25, 0);
    ctx.lineTo(-15, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.lineTo(25, 0);
    ctx.stroke();
}

function drawSwitch(component) {
    // Terminales fijos
    ctx.fillStyle = '#C0C0C0';
    ctx.beginPath();
    ctx.arc(-25, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(25, 0, 5, 0, Math.PI * 2);
    ctx.fill();

    // Cables a los terminales
    ctx.strokeStyle = '#C0C0C0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-35, 0);
    ctx.lineTo(-25, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(25, 0);
    ctx.lineTo(35, 0);
    ctx.stroke();

    // Palanca del interruptor
    ctx.save();
    ctx.translate(-25, 0);

    if (component.isOpen) {
        // Abierto (palanca inclinada hacia arriba)
        ctx.rotate(-Math.PI / 6);
        ctx.strokeStyle = '#F44336';
    } else {
        // Cerrado (palanca horizontal)
        ctx.strokeStyle = '#4CAF50';
    }

    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(50, 0);
    ctx.stroke();

    // Punta de la palanca
    ctx.fillStyle = component.isOpen ? '#F44336' : '#4CAF50';
    ctx.beginPath();
    ctx.arc(50, 0, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Texto de estado
    ctx.fillStyle = component.isOpen ? '#F44336' : '#4CAF50';
    ctx.font = 'bold 10px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(component.isOpen ? 'ABIERTO' : 'CERRADO', 0, -20);

    // Indicador de interactividad durante simulación
    if (simulator.simulationRunning) {
        ctx.fillStyle = '#FFD700';
        ctx.font = '8px Arial';
        ctx.fillText('(Doble clic para cambiar)', 0, 25);

        // Borde brillante para indicar que es clickeable
        const time = Date.now() / 1000;
        const pulse = 0.5 + Math.sin(time * 4) * 0.5;
        ctx.strokeStyle = `rgba(255, 215, 0, ${pulse})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 40, 0, Math.PI * 2);
        ctx.stroke();
    }
}

function drawMotor(component) {
    // Cuerpo del motor (cilindro)
    ctx.fillStyle = '#555';
    ctx.fillRect(-15, -12, 30, 24);

    // Detalles del motor
    ctx.fillStyle = '#333';
    ctx.fillRect(-15, -8, 30, 3);
    ctx.fillRect(-15, 5, 30, 3);

    // Eje del motor
    ctx.fillStyle = '#C0C0C0';
    ctx.fillRect(15, -3, 15, 6);

    // Indicador de rotación si está funcionando
    if (component.isRunning && component.speed > 0) {
        const time = Date.now() / 1000;
        const rotation = (time * component.speed * 10) % (Math.PI * 2);

        ctx.save();
        ctx.translate(22, 0);
        ctx.rotate(rotation);

        // Cruz giratoria en el eje
        ctx.strokeStyle = '#FFD700';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-5, 0);
        ctx.lineTo(5, 0);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, -5);
        ctx.lineTo(0, 5);
        ctx.stroke();

        ctx.restore();

        // Indicador visual de funcionamiento
        ctx.fillStyle = '#4CAF50';
        ctx.beginPath();
        ctx.arc(-18, -15, 3, 0, Math.PI * 2);
        ctx.fill();
    } else {
        // Apagado
        ctx.fillStyle = '#888';
        ctx.beginPath();
        ctx.arc(-18, -15, 3, 0, Math.PI * 2);
        ctx.fill();
    }

    // Terminales
    ctx.strokeStyle = '#C0C0C0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-15, -20);
    ctx.lineTo(-15, -30);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-15, 20);
    ctx.lineTo(-15, 30);
    ctx.stroke();

    // Etiquetas de polaridad
    ctx.fillStyle = '#FF0000';
    ctx.font = 'bold 10px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('+', -15, -20);
    ctx.fillStyle = '#0000FF';
    ctx.fillText('-', -15, 30);
}

function drawPropeller(component) {
    // La rotación se actualiza en renderLoop, aquí solo dibujamos

    // Log ocasional para verificar
    if (Math.random() < 0.01) {
        console.log('Dibujando hélice - isSpinning:', component.isSpinning, 'rotation:', component.propellerRotation);
    }

    // Hub central
    ctx.fillStyle = '#333';
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#666';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Dibujar aspas
    ctx.save();
    ctx.rotate(component.propellerRotation || 0);

    const numBlades = 3;
    for (let i = 0; i < numBlades; i++) {
        const angle = (Math.PI * 2 * i) / numBlades;
        ctx.save();
        ctx.rotate(angle);

        // Aspa
        ctx.fillStyle = component.isSpinning ? '#2196F3' : '#555';
        ctx.beginPath();
        ctx.ellipse(12, 0, 15, 4, 0, 0, Math.PI * 2);
        ctx.fill();

        // Borde del aspa
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.restore();
    }

    ctx.restore();

    // Efecto de movimiento si está girando rápido
    if (component.isSpinning && component.rotationSpeed > 0.3) {
        ctx.strokeStyle = `rgba(33, 150, 243, ${0.3 * component.rotationSpeed})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 25, 0, Math.PI * 2);
        ctx.stroke();
    }

    // Terminal de conexión
    ctx.strokeStyle = '#C0C0C0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -25);
    ctx.lineTo(0, -35);
    ctx.stroke();

    // Etiqueta
    ctx.fillStyle = '#FFD700';
    ctx.font = 'bold 9px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('M', 0, -20);
}

// Función para dibujar terminales clicables
function drawComponentTerminals(component) {
    const rotation = component.rotation || 0;

    // Función auxiliar para rotar un punto
    const rotatePoint = (px, py) => {
        const cos = Math.cos(rotation);
        const sin = Math.sin(rotation);
        return {
            x: component.x + (px * cos - py * sin),
            y: component.y + (px * sin + py * cos)
        };
    };

    if (component.type === 'ground') {
        // Terminal de tierra
        const gndPos = rotatePoint(0, -20);

        // Resaltar si está bajo el cursor
        const isHovered = hoveredTerminal &&
                         hoveredTerminal.component.id === component.id;

        ctx.beginPath();
        ctx.arc(gndPos.x, gndPos.y, 6, 0, Math.PI * 2);
        ctx.fillStyle = isHovered ? '#00FF00' : '#FFD700';
        ctx.fill();
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.stroke();

        return;
    }

    let terminals = [];

    switch(component.type) {
        case 'battery':
            const batPos = rotatePoint(-20, -12);
            const batNeg = rotatePoint(20, -2);
            terminals = [
                { x: batPos.x, y: batPos.y, color: '#FF0000', label: '+' },
                { x: batNeg.x, y: batNeg.y, color: '#0000FF', label: '-' }
            ];
            break;
        case 'battery9v':
            const bat9Pos = rotatePoint(-24, -12);
            const bat9Neg = rotatePoint(24, -2);
            terminals = [
                { x: bat9Pos.x, y: bat9Pos.y, color: '#FF0000', label: '+' },
                { x: bat9Neg.x, y: bat9Neg.y, color: '#0000FF', label: '-' }
            ];
            break;
        case 'resistor':
            const resA = rotatePoint(-35, 0);
            const resB = rotatePoint(35, 0);
            terminals = [
                { x: resA.x, y: resA.y, color: '#FFD700', label: 'A' },
                { x: resB.x, y: resB.y, color: '#FFD700', label: 'B' }
            ];
            break;
        case 'capacitor':
            const capA = rotatePoint(-25, 0);
            const capB = rotatePoint(25, 0);
            terminals = [
                { x: capA.x, y: capA.y, color: '#FF0000', label: '+' },
                { x: capB.x, y: capB.y, color: '#0000FF', label: '-' }
            ];
            break;
        case 'led':
            const ledAnode = rotatePoint(0, -25);
            const ledCathode = rotatePoint(0, 25);
            terminals = [
                { x: ledAnode.x, y: ledAnode.y, color: '#FF0000', label: '+' },
                { x: ledCathode.x, y: ledCathode.y, color: '#0000FF', label: '-' }
            ];
            break;
        case 'bulb':
            const bulbA = rotatePoint(-25, 0);
            const bulbB = rotatePoint(25, 0);
            terminals = [
                { x: bulbA.x, y: bulbA.y, color: '#FFD700', label: 'A' },
                { x: bulbB.x, y: bulbB.y, color: '#FFD700', label: 'B' }
            ];
            break;
        case 'motor':
            const motorPos = rotatePoint(-15, -30);
            const motorNeg = rotatePoint(-15, 30);
            terminals = [
                { x: motorPos.x, y: motorPos.y, color: '#FF0000', label: '+' },
                { x: motorNeg.x, y: motorNeg.y, color: '#0000FF', label: '-' }
            ];
            break;
        case 'propeller':
            const propConn = rotatePoint(0, -35);
            terminals = [
                { x: propConn.x, y: propConn.y, color: '#FFD700', label: 'M' }
            ];
            break;
        case 'switch':
            const swA = rotatePoint(-35, 0);
            const swB = rotatePoint(35, 0);
            terminals = [
                { x: swA.x, y: swA.y, color: '#FFD700', label: 'A' },
                { x: swB.x, y: swB.y, color: '#FFD700', label: 'B' }
            ];
            break;
    }

    terminals.forEach((term, index) => {
        const isHovered = hoveredTerminal &&
                         hoveredTerminal.component.id === component.id &&
                         hoveredTerminal.terminal === (term.label === '+' ? 'positive' :
                                                      term.label === '-' ? 'negative' :
                                                      term.label === 'A' ? 'A' :
                                                      term.label === 'B' ? 'B' :
                                                      index === 0 ? 'anode' : 'cathode');

        const isConnecting = connectionStart && connectionStart.component.id === component.id;

        // Círculo del terminal
        ctx.beginPath();
        ctx.arc(term.x, term.y, isHovered ? 8 : 6, 0, Math.PI * 2);
        ctx.fillStyle = isHovered ? '#00FF00' : term.color;
        ctx.fill();
        ctx.strokeStyle = isConnecting ? '#00FF00' : '#000';
        ctx.lineWidth = isHovered ? 3 : 2;
        ctx.stroke();

        // Etiqueta del terminal (pequeña)
        if (isHovered || isConnecting) {
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 10px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(term.label, term.x, term.y);
        }
    });
}

function drawWire(wire) {
    ctx.beginPath();
    ctx.moveTo(wire.from.x, wire.from.y);
    ctx.lineTo(wire.to.x, wire.to.y);
    ctx.strokeStyle = '#FFD700'; // Amarillo brillante para mejor visibilidad
    ctx.lineWidth = 4;
    ctx.stroke();

    // Punto de inicio
    ctx.beginPath();
    ctx.arc(wire.from.x, wire.from.y, 6, 0, Math.PI * 2);

    // Si es extremo libre, dibujarlo diferente (más grande y con borde)
    if (!wire.from.isTerminal) {
        ctx.fillStyle = '#00FF00'; // Verde para extremos libres
        ctx.fill();
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.stroke();
    } else {
        ctx.fillStyle = '#FFA500'; // Naranja para terminales conectados
        ctx.fill();
    }

    // Punto final
    ctx.beginPath();
    ctx.arc(wire.to.x, wire.to.y, 6, 0, Math.PI * 2);

    // Si es extremo libre, dibujarlo diferente
    if (!wire.to.isTerminal) {
        ctx.fillStyle = '#00FF00'; // Verde para extremos libres
        ctx.fill();
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.stroke();
    } else {
        ctx.fillStyle = '#FFA500'; // Naranja para terminales conectados
        ctx.fill();
    }
}

function drawComponentLabel(component, results) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    const screenX = component.x * zoom + pan.x;
    const screenY = component.y * zoom + pan.y;

    const voltage = results.voltages[component.id];
    const current = results.currents[component.id];

    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(screenX - 40, screenY + 30, 80, 35);

    ctx.fillStyle = '#4CAF50';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';

    if (voltage !== undefined) {
        ctx.fillText(`V: ${voltage.toFixed(2)}V`, screenX, screenY + 45);
    }
    if (current !== undefined) {
        ctx.fillText(`I: ${(current * 1000).toFixed(1)}mA`, screenX, screenY + 58);
    }

    ctx.restore();
}

// ===== SIMULACIÓN =====

function runSimulation() {
    simulator.stopSimulation();

    // Limpiar explosiones anteriores
    explosions = [];

    const results = simulator.analyzeCircuit();
    simulationResults = results;

    if (!results.valid) {
        // Si hay cortocircuito, crear UNA explosión
        if (results.shortCircuits && results.shortCircuits.length > 0) {
            showNotification('💥 ¡CORTOCIRCUITO DETECTADO! EXPLOSIÓN 💥', 'error');

            // Crear solo una explosión en la primera batería con cortocircuito
            const firstShortCircuit = results.shortCircuits[0];
            const battery = simulator.components.find(c => c.id === firstShortCircuit.battery);
            if (battery) {
                createExplosion(battery.x, battery.y);
            }
        } else {
            showNotification(results.errors.join(', '), 'error');
        }
        displaySimulationResults(results);
        return;
    }

    if (results.warnings.length > 0) {
        showNotification(results.warnings.join(', '), 'warning');
    }

    simulator.startSimulation();

    // Mostrar botón de detener y ocultar botón de simular
    document.getElementById('simulateBtn').style.display = 'none';
    document.getElementById('stopBtn').style.display = 'flex';

    showNotification('Simulación iniciada correctamente', 'success');
    displaySimulationResults(results);
}

function stopSimulation() {
    simulator.stopSimulation();
    simulationResults = null;

    // Apagar todos los componentes activos
    simulator.components.forEach(component => {
        if (component.type === 'led' || component.type === 'bulb') {
            component.isOn = false;
            component.brightness = 0;
        }
        if (component.type === 'motor') {
            component.isRunning = false;
            component.speed = 0;
        }
        if (component.type === 'propeller') {
            component.isSpinning = false;
            component.rotationSpeed = 0;
        }
    });

    // Mostrar botón de simular y ocultar botón de detener
    document.getElementById('simulateBtn').style.display = 'flex';
    document.getElementById('stopBtn').style.display = 'none';

    showNotification('Simulación detenida', 'info');
    render();
}

function displaySimulationResults(results) {
    const container = document.querySelector('.results-content');

    if (!results.valid) {
        let errorHTML = '<div class="error-text"><strong>Error en el circuito:</strong><br>';

        // Si hay cortocircuito, mostrar mensaje especial con animación
        if (results.shortCircuits && results.shortCircuits.length > 0) {
            errorHTML += `
                <div style="text-align: center; padding: 20px 0;">
                    <div style="font-size: 48px; animation: pulse 0.5s infinite;">💥</div>
                    <div style="font-size: 24px; color: #FF0000; font-weight: bold; margin: 10px 0;">
                        ¡CORTOCIRCUITO!
                    </div>
                    <div style="font-size: 14px; margin: 10px 0;">
                        Se detectaron ${results.shortCircuits.length} cortocircuito(s)
                    </div>
                    <div style="font-size: 12px; color: #FFA500; margin-top: 15px;">
                        ⚠️ En la vida real esto causaría:<br>
                        • Explosión y fuego 🔥<br>
                        • Daño a componentes 💥<br>
                        • Descarga de batería instantánea 🔋<br>
                        • Riesgo de lesiones graves ⚡<br>
                        <br>
                        <strong>¡Siempre usa resistencias limitadoras!</strong>
                    </div>
                </div>
            `;
        }

        errorHTML += results.errors.map(e => `• ${e}`).join('<br>') + '</div>';
        container.innerHTML = errorHTML;
        return;
    }

    let html = '<div class="success-text">✓ Circuito válido</div>';

    if (results.totalCurrent !== undefined) {
        html += `
            <div class="result-item">
                <span class="result-label">Corriente Total:</span>
                <span class="result-value">${(results.totalCurrent * 1000).toFixed(2)} mA</span>
            </div>
            <div class="result-item">
                <span class="result-label">Potencia Total:</span>
                <span class="result-value">${results.totalPower.toFixed(3)} W</span>
            </div>
            <div class="result-item">
                <span class="result-label">Resistencia Equiv:</span>
                <span class="result-value">${results.equivalentResistance.toFixed(2)} Ω</span>
            </div>
        `;
    }

    if (results.warnings.length > 0) {
        html += `
            <div class="warning-text">
                <strong>Advertencias:</strong><br>
                ${results.warnings.map(w => `• ${w}`).join('<br>')}
            </div>
        `;
    }

    container.innerHTML = html;
}

// ===== LOOP DE ANIMACIÓN =====

function renderLoop() {
    // Control de FPS para evitar congelamiento
    const now = Date.now();
    const delta = now - lastFrameTime;

    // Solo actualizar si han pasado al menos 16ms (60 FPS máximo)
    if (delta < 16) {
        animationFrameId = requestAnimationFrame(renderLoop);
        return;
    }

    // Calcular delta en segundos para animaciones consistentes
    const deltaSeconds = delta / 1000;
    lastFrameTime = now;

    render();

    // Solo actualizar explosiones si hay alguna activa
    if (explosions.length > 0) {
        updateExplosions();
        drawExplosions();
    }

    // Actualizar rotación de hélices en cada frame (independiente de la simulación)
    simulator.components.forEach(component => {
        if (component.type === 'propeller') {
            if (component.isSpinning && component.rotationSpeed > 0) {
                // rotationSpeed es 0..1; escalar a una velocidad angular visible (rad/s)
                const maxAngularVelocity = 10.0; // rad/s (ajustable)
                component.propellerRotation = (component.propellerRotation || 0) + (component.rotationSpeed * maxAngularVelocity * deltaSeconds);
                // Mantener valor dentro de 0..2π para evitar overflow
                if (component.propellerRotation > Math.PI * 2) {
                    component.propellerRotation = component.propellerRotation % (Math.PI * 2);
                }
            }
        }
    });

    // Animar flujo de corriente si la simulación está activa
    if (simulator.simulationRunning && simulationResults) {
        ctx.save();
        ctx.setTransform(zoom, 0, 0, zoom, pan.x, pan.y);
        simulator.animateCurrentFlow(ctx, simulationResults);
        ctx.restore();
    }

    animationFrameId = requestAnimationFrame(renderLoop);
}

// ===== PROPIEDADES =====

function updatePropertiesPanel() {
    const panel = document.getElementById('propertiesContent');

    if (!selectedComponent) {
        panel.innerHTML = `
            <div class="no-selection">
                <svg width="60" height="60" viewBox="0 0 60 60">
                    <circle cx="30" cy="30" r="25" fill="none" stroke="#ccc" stroke-width="2"/>
                    <text x="30" y="38" text-anchor="middle" fill="#ccc" font-size="24">?</text>
                </svg>
                <p>Selecciona un componente para editar sus propiedades</p>
            </div>
        `;
        return;
    }

    const rotationDegrees = Math.round(((selectedComponent.rotation || 0) * 180 / Math.PI) % 360);

    let html = `
        <h3>${selectedComponent.name || getComponentName(selectedComponent.type)}</h3>
        <div class="property-group">
            <label>Rotación</label>
            <div style="display: flex; gap: 8px; align-items: center; margin-top: 8px;">
                <button class="btn-secondary" onclick="rotateComponentLeft()" style="flex: 1; padding: 8px;">
                    <svg width="16" height="16" viewBox="0 0 16 16" style="vertical-align: middle;">
                        <path d="M8 3 A5 5 0 1 0 3 8" fill="none" stroke="currentColor" stroke-width="1.5"/>
                        <path d="M8 3 L10 1 L10 5 Z" fill="currentColor"/>
                    </svg>
                    ↺ -90°
                </button>
                <span style="font-size: 14px; font-weight: bold; color: var(--primary-color); min-width: 50px; text-align: center;">
                    ${rotationDegrees}°
                </span>
                <button class="btn-secondary" onclick="rotateComponentRight()" style="flex: 1; padding: 8px;">
                    ↻ +90°
                    <svg width="16" height="16" viewBox="0 0 16 16" style="vertical-align: middle;">
                        <path d="M8 3 A5 5 0 1 1 13 8" fill="none" stroke="currentColor" stroke-width="1.5"/>
                        <path d="M8 3 L6 1 L6 5 Z" fill="currentColor"/>
                    </svg>
                </button>
            </div>
            <p style="font-size: 11px; color: var(--text-secondary); margin-top: 6px; text-align: center;">
                Atajo: Presiona <kbd style="background: var(--bg-elevated); padding: 2px 6px; border-radius: 3px; font-family: monospace;">R</kbd>
            </p>
        </div>
    `;

    switch(selectedComponent.type) {
        case 'battery':
            html += `
                <div class="property-group">
                    <label>Voltaje (V)</label>
                    <div class="input-group">
                        <input type="number" id="prop_voltage" value="${selectedComponent.voltage}" min="0" step="0.1">
                        <span class="input-addon">V</span>
                    </div>
                </div>
            `;
            break;
        case 'resistor':
            html += `
                <div class="property-group">
                    <label>Resistencia (Ω)</label>
                    <div class="input-group">
                        <input type="number" id="prop_resistance" value="${selectedComponent.resistance}" min="0" step="1">
                        <span class="input-addon">Ω</span>
                    </div>
                </div>
            `;
            break;
        case 'capacitor':
            html += `
                <div class="property-group">
                    <label>Capacitancia (μF)</label>
                    <div class="input-group">
                        <input type="number" id="prop_capacitance" value="${selectedComponent.capacitance}" min="0" step="1">
                        <span class="input-addon">μF</span>
                    </div>
                </div>
            `;
            break;
        case 'led':
            html += `
                <div class="property-group">
                    <label>Color del LED</label>
                    <select id="prop_color" onchange="onLEDColorChange(this.value)" style="width: 100%; padding: 10px; background: var(--bg-tertiary); border: 1px solid var(--border-color); border-radius: 6px; color: var(--text-primary);">
                        <option value="#F44336" ${selectedComponent.color === '#F44336' ? 'selected' : ''}>🔴 Rojo</option>
                        <option value="#4CAF50" ${selectedComponent.color === '#4CAF50' ? 'selected' : ''}>🟢 Verde</option>
                        <option value="#2196F3" ${selectedComponent.color === '#2196F3' ? 'selected' : ''}>🔵 Azul</option>
                        <option value="#FFEB3B" ${selectedComponent.color === '#FFEB3B' ? 'selected' : ''}>🟡 Amarillo</option>
                        <option value="#FF9800" ${selectedComponent.color === '#FF9800' ? 'selected' : ''}>🟠 Naranja</option>
                        <option value="#9C27B0" ${selectedComponent.color === '#9C27B0' ? 'selected' : ''}>🟣 Morado</option>
                        <option value="#FFFFFF" ${selectedComponent.color === '#FFFFFF' ? 'selected' : ''}>⚪ Blanco</option>
                    </select>
                </div>
            `;
            break;
        case 'switch':
            html += `
                <div class="property-group">
                    <label>Estado del Interruptor</label>
                    <button class="btn-primary" onclick="toggleSwitch()" style="width: 100%; margin-top: 8px;">
                        ${selectedComponent.isOpen ? '🔴 Cerrar Interruptor' : '🟢 Abrir Interruptor'}
                    </button>
                    <p style="font-size: 12px; color: var(--text-secondary); margin-top: 8px;">
                        Estado actual: <strong>${selectedComponent.isOpen ? 'ABIERTO (no pasa corriente)' : 'CERRADO (pasa corriente)'}</strong>
                    </p>
                    ${simulator.simulationRunning ? `
                        <div style="background: rgba(255, 193, 7, 0.2); border: 1px solid var(--warning-color); border-radius: 6px; padding: 10px; margin-top: 12px;">
                            <p style="font-size: 11px; color: var(--warning-color); margin: 0;">
                                ⚡ <strong>Simulación activa</strong><br>
                                Puedes cambiar el interruptor en tiempo real:
                                <br>• Haz doble clic sobre el interruptor
                                <br>• O usa el botón de arriba
                            </p>
                        </div>
                    ` : ''}
                </div>
            `;
            break;
    }

    html += `<button class="btn-primary" style="width: 100%; margin-top: 12px;" onclick="applyProperties()">Aplicar</button>`;

    panel.innerHTML = html;
}

// Función llamada al cambiar color en el select (aplica inmediatamente)
function onLEDColorChange(value) {
    if (!selectedComponent) return;
    selectedComponent.color = value;
    // Forzar re-render y actualizar el panel para reflejar la selección
    render();
    updatePropertiesPanel();
}

// Función para alternar el estado del interruptor
function toggleSwitch() {
    if (!selectedComponent || selectedComponent.type !== 'switch') return;
    selectedComponent.isOpen = !selectedComponent.isOpen;
    showNotification(`Interruptor ${selectedComponent.isOpen ? 'abierto' : 'cerrado'}`, 'info');

    // Si hay simulación activa, recalcular inmediatamente
    if (simulator.simulationRunning) {
        const results = simulator.analyzeCircuit();
        simulationResults = results;
        displaySimulationResults(results);
    }

    render();
    updatePropertiesPanel();
}

// Funciones de rotación
function rotateComponentRight() {
    if (!selectedComponent) return;
    selectedComponent.rotation = (selectedComponent.rotation || 0) + Math.PI / 2;
    if (selectedComponent.rotation >= Math.PI * 2) {
        selectedComponent.rotation = 0;
    }
    const degrees = Math.round((selectedComponent.rotation * 180 / Math.PI) % 360);
    showNotification(`Rotado a ${degrees}°`, 'info');
    render();
    updatePropertiesPanel();
}

function rotateComponentLeft() {
    if (!selectedComponent) return;
    selectedComponent.rotation = (selectedComponent.rotation || 0) - Math.PI / 2;
    if (selectedComponent.rotation < 0) {
        selectedComponent.rotation = Math.PI * 1.5;
    }
    const degrees = Math.round((selectedComponent.rotation * 180 / Math.PI) % 360);
    showNotification(`Rotado a ${degrees}°`, 'info');
    render();
    updatePropertiesPanel();
}

function applyProperties() {
    if (!selectedComponent) return;

    switch(selectedComponent.type) {
        case 'battery':
            const voltage = document.getElementById('prop_voltage');
            if (voltage) selectedComponent.voltage = parseFloat(voltage.value);
            break;
        case 'resistor':
            const resistance = document.getElementById('prop_resistance');
            if (resistance) {
                selectedComponent.resistance = parseFloat(resistance.value);
                // Calcular y asignar bandas de color automáticamente
                selectedComponent.bands = computeResistorBands(selectedComponent.resistance);
            }
            break;
        case 'capacitor':
            const capacitance = document.getElementById('prop_capacitance');
            if (capacitance) selectedComponent.capacitance = parseFloat(capacitance.value);
            break;
        case 'led':
            const color = document.getElementById('prop_color');
            if (color) selectedComponent.color = color.value;
            break;
    }

    showNotification('Propiedades actualizadas', 'success');
    render();
}

// ===== MODAL =====

function showComponentModal(component) {
    // Implementación futura para configuración avanzada
}

function closeModal() {
    document.getElementById('componentModal').classList.remove('active');
}

function saveComponentProperties() {
    closeModal();
}

// ===== UTILIDADES =====

function clearCircuit() {
    if (confirm('¿Estás seguro de que quieres limpiar el circuito?')) {
        simulator.clear();
        selectedComponent = null;
        simulationResults = null;
        updatePropertiesPanel();
        displaySimulationResults({ valid: false, errors: [] });
        document.querySelector('.results-content').innerHTML = '<p class="info-text">Ejecuta la simulación para ver resultados</p>';
        showNotification('Circuito limpiado', 'info');
        render();
    }
}

// ===== CARGA DE CIRCUITOS DE EJEMPLO =====

function loadCircuitExample(exampleType) {
    switch(exampleType) {
        case 'parallel':
            loadParallelCircuitExample();
            break;
        case 'series':
            loadSeriesCircuitExample();
            break;
        case 'motor':
            loadMotorCircuitExample();
            break;
        case 'mixed':
            loadMixedCircuitExample();
            break;
        case 'capacitor':
            loadCapacitorCircuitExample();
            break;
        case 'bulb':
            loadBulbCircuitExample();
            break;
        case 'shortcircuit':
            loadShortCircuitExample();
            break;
        default:
            showNotification('Ejemplo no encontrado', 'warning');
    }
}

function loadParallelCircuitExample() {
    // Limpiar circuito actual
    simulator.clear();
    selectedComponent = null;
    simulationResults = null;

    // Crear componentes del circuito en paralelo
    // Batería 9V
    const battery = createComponent('battery9v', 150, 300);
    battery.id = 'bat1';
    simulator.addComponent(battery);

    // Tierra
    const ground = createComponent('ground', 150, 450);
    ground.id = 'gnd1';
    simulator.addComponent(ground);

    // Resistencia 1 (rama superior) - 220 ohms
    const resistor1 = createComponent('resistor', 350, 200);
    resistor1.id = 'r1';
    resistor1.resistance = 220;
    resistor1.bands = computeResistorBands(220);
    simulator.addComponent(resistor1);

    // LED 1 (rama superior) - Rojo
    const led1 = createComponent('led', 550, 200);
    led1.id = 'led1';
    led1.color = '#FF0000';
    simulator.addComponent(led1);

    // Resistencia 2 (rama media) - 330 ohms
    const resistor2 = createComponent('resistor', 350, 300);
    resistor2.id = 'r2';
    resistor2.resistance = 330;
    resistor2.bands = computeResistorBands(330);
    simulator.addComponent(resistor2);

    // LED 2 (rama media) - Verde
    const led2 = createComponent('led', 550, 300);
    led2.id = 'led2';
    led2.color = '#00FF00';
    simulator.addComponent(led2);

    // Resistencia 3 (rama inferior) - 470 ohms
    const resistor3 = createComponent('resistor', 350, 400);
    resistor3.id = 'r3';
    resistor3.resistance = 470;
    resistor3.bands = computeResistorBands(470);
    simulator.addComponent(resistor3);

    // LED 3 (rama inferior) - Azul
    const led3 = createComponent('led', 550, 400);
    led3.id = 'led3';
    led3.color = '#0000FF';
    simulator.addComponent(led3);

    // Crear conexiones (cables)
    simulator.addWire(
        { componentId: 'bat1', terminal: 'positive', x: battery.x - 24, y: battery.y - 12, component: battery, isTerminal: true },
        { componentId: null, terminal: null, x: 250, y: 300, component: null, isTerminal: false }
    );

    // Ramas en paralelo
    simulator.addWire(
        { componentId: null, terminal: null, x: 250, y: 300, component: null, isTerminal: false },
        { componentId: null, terminal: null, x: 250, y: 200, component: null, isTerminal: false }
    );
    simulator.addWire(
        { componentId: null, terminal: null, x: 250, y: 200, component: null, isTerminal: false },
        { componentId: 'r1', terminal: 'A', x: resistor1.x - 35, y: resistor1.y, component: resistor1, isTerminal: true }
    );

    simulator.addWire(
        { componentId: null, terminal: null, x: 250, y: 300, component: null, isTerminal: false },
        { componentId: 'r2', terminal: 'A', x: resistor2.x - 35, y: resistor2.y, component: resistor2, isTerminal: true }
    );

    simulator.addWire(
        { componentId: null, terminal: null, x: 250, y: 300, component: null, isTerminal: false },
        { componentId: null, terminal: null, x: 250, y: 400, component: null, isTerminal: false }
    );
    simulator.addWire(
        { componentId: null, terminal: null, x: 250, y: 400, component: null, isTerminal: false },
        { componentId: 'r3', terminal: 'A', x: resistor3.x - 35, y: resistor3.y, component: resistor3, isTerminal: true }
    );

    // Conectar resistencias a LEDs
    simulator.addWire(
        { componentId: 'r1', terminal: 'B', x: resistor1.x + 35, y: resistor1.y, component: resistor1, isTerminal: true },
        { componentId: 'led1', terminal: 'anode', x: led1.x, y: led1.y - 25, component: led1, isTerminal: true }
    );

    simulator.addWire(
        { componentId: 'r2', terminal: 'B', x: resistor2.x + 35, y: resistor2.y, component: resistor2, isTerminal: true },
        { componentId: 'led2', terminal: 'anode', x: led2.x, y: led2.y - 25, component: led2, isTerminal: true }
    );

    simulator.addWire(
        { componentId: 'r3', terminal: 'B', x: resistor3.x + 35, y: resistor3.y, component: resistor3, isTerminal: true },
        { componentId: 'led3', terminal: 'anode', x: led3.x, y: led3.y - 25, component: led3, isTerminal: true }
    );

    // Conectar LEDs a nodo común
    simulator.addWire(
        { componentId: 'led1', terminal: 'cathode', x: led1.x, y: led1.y + 25, component: led1, isTerminal: true },
        { componentId: null, terminal: null, x: 650, y: 200, component: null, isTerminal: false }
    );
    simulator.addWire(
        { componentId: null, terminal: null, x: 650, y: 200, component: null, isTerminal: false },
        { componentId: null, terminal: null, x: 650, y: 450, component: null, isTerminal: false }
    );

    simulator.addWire(
        { componentId: 'led2', terminal: 'cathode', x: led2.x, y: led2.y + 25, component: led2, isTerminal: true },
        { componentId: null, terminal: null, x: 650, y: 300, component: null, isTerminal: false }
    );
    simulator.addWire(
        { componentId: null, terminal: null, x: 650, y: 300, component: null, isTerminal: false },
        { componentId: null, terminal: null, x: 650, y: 450, component: null, isTerminal: false }
    );

    simulator.addWire(
        { componentId: 'led3', terminal: 'cathode', x: led3.x, y: led3.y + 25, component: led3, isTerminal: true },
        { componentId: null, terminal: null, x: 650, y: 400, component: null, isTerminal: false }
    );
    simulator.addWire(
        { componentId: null, terminal: null, x: 650, y: 400, component: null, isTerminal: false },
        { componentId: null, terminal: null, x: 650, y: 450, component: null, isTerminal: false }
    );

    // Cerrar circuito
    simulator.addWire(
        { componentId: null, terminal: null, x: 650, y: 450, component: null, isTerminal: false },
        { componentId: 'gnd1', terminal: 'ground', x: ground.x, y: ground.y - 20, component: ground, isTerminal: true }
    );

    simulator.addWire(
        { componentId: 'gnd1', terminal: 'ground', x: ground.x, y: ground.y - 20, component: ground, isTerminal: true },
        { componentId: 'bat1', terminal: 'negative', x: battery.x + 24, y: battery.y - 2, component: battery, isTerminal: true }
    );

    updatePropertiesPanel();
    showNotification('Circuito en Paralelo cargado - 3 ramas independientes con LEDs', 'success');
    render();
}

function loadSeriesCircuitExample() {
    simulator.clear();
    selectedComponent = null;
    simulationResults = null;

    // Batería
    const battery = createComponent('battery', 150, 250);
    battery.id = 'bat1';
    simulator.addComponent(battery);

    // Interruptor
    const switch1 = createComponent('switch', 300, 250);
    switch1.id = 'sw1';
    switch1.isOpen = false; // Cerrado por defecto
    simulator.addComponent(switch1);

    // Resistencia
    const resistor = createComponent('resistor', 500, 250);
    resistor.id = 'r1';
    resistor.resistance = 330;
    resistor.bands = computeResistorBands(330);
    simulator.addComponent(resistor);

    // LED
    const led = createComponent('led', 700, 250);
    led.id = 'led1';
    led.color = '#FFFF00'; // Amarillo
    led.rotation = Math.PI / 2; // Rotar 90 grados
    simulator.addComponent(led);

    // Tierra
    const ground = createComponent('ground', 700, 400);
    ground.id = 'gnd1';
    simulator.addComponent(ground);

    // Cables en serie
    simulator.addWire(
        { componentId: 'bat1', terminal: 'positive', x: battery.x - 20, y: battery.y - 12, component: battery, isTerminal: true },
        { componentId: 'sw1', terminal: 'A', x: switch1.x - 35, y: switch1.y, component: switch1, isTerminal: true }
    );

    simulator.addWire(
        { componentId: 'sw1', terminal: 'B', x: switch1.x + 35, y: switch1.y, component: switch1, isTerminal: true },
        { componentId: null, terminal: null, x: 400, y: 250, component: null, isTerminal: false }
    );

    simulator.addWire(
        { componentId: null, terminal: null, x: 400, y: 250, component: null, isTerminal: false },
        { componentId: 'r1', terminal: 'A', x: resistor.x - 35, y: resistor.y, component: resistor, isTerminal: true }
    );

    simulator.addWire(
        { componentId: 'r1', terminal: 'B', x: resistor.x + 35, y: resistor.y, component: resistor, isTerminal: true },
        { componentId: 'led1', terminal: 'anode', x: led.x - 25, y: led.y, component: led, isTerminal: true }
    );

    simulator.addWire(
        { componentId: 'led1', terminal: 'cathode', x: led.x + 25, y: led.y, component: led, isTerminal: true },
        { componentId: null, terminal: null, x: 700, y: 350, component: null, isTerminal: false }
    );

    simulator.addWire(
        { componentId: null, terminal: null, x: 700, y: 350, component: null, isTerminal: false },
        { componentId: 'gnd1', terminal: 'ground', x: ground.x, y: ground.y - 20, component: ground, isTerminal: true }
    );

    simulator.addWire(
        { componentId: 'gnd1', terminal: 'ground', x: ground.x, y: ground.y - 20, component: ground, isTerminal: true },
        { componentId: null, terminal: null, x: 150, y: 400, component: null, isTerminal: false }
    );

    simulator.addWire(
        { componentId: null, terminal: null, x: 150, y: 400, component: null, isTerminal: false },
        { componentId: 'bat1', terminal: 'negative', x: battery.x + 20, y: battery.y - 2, component: battery, isTerminal: true }
    );

    updatePropertiesPanel();
    showNotification('Circuito en Serie cargado - Usa el interruptor para controlar el LED (doble clic)', 'success');
    render();
}

function loadMotorCircuitExample() {
    simulator.clear();
    selectedComponent = null;
    simulationResults = null;

    // Batería 9V para más potencia
    const battery = createComponent('battery9v', 150, 300);
    battery.id = 'bat1';
    simulator.addComponent(battery);

    // Interruptor
    const switch1 = createComponent('switch', 300, 250);
    switch1.id = 'sw1';
    switch1.isOpen = false;
    simulator.addComponent(switch1);

    // Motor
    const motor = createComponent('motor', 500, 300);
    motor.id = 'motor1';
    simulator.addComponent(motor);

    // Hélice conectada al motor
    const propeller = createComponent('propeller', 517, 290);
    propeller.id = 'prop1';
    propeller.attachedToMotorId = 'motor1';
    simulator.addComponent(propeller);

    // Tierra
    const ground = createComponent('ground', 150, 450);
    ground.id = 'gnd1';
    simulator.addComponent(ground);

    // Cables
    simulator.addWire(
        { componentId: 'bat1', terminal: 'positive', x: battery.x - 24, y: battery.y - 12, component: battery, isTerminal: true },
        { componentId: null, terminal: null, x: 250, y: 250, component: null, isTerminal: false }
    );

    simulator.addWire(
        { componentId: null, terminal: null, x: 250, y: 250, component: null, isTerminal: false },
        { componentId: 'sw1', terminal: 'A', x: switch1.x - 35, y: switch1.y, component: switch1, isTerminal: true }
    );

    simulator.addWire(
        { componentId: 'sw1', terminal: 'B', x: switch1.x + 35, y: switch1.y, component: switch1, isTerminal: true },
        { componentId: null, terminal: null, x: 400, y: 250, component: null, isTerminal: false }
    );

    simulator.addWire(
        { componentId: null, terminal: null, x: 400, y: 250, component: null, isTerminal: false },
        { componentId: null, terminal: null, x: 400, y: 270, component: null, isTerminal: false }
    );

    simulator.addWire(
        { componentId: null, terminal: null, x: 400, y: 270, component: null, isTerminal: false },
        { componentId: 'motor1', terminal: 'positive', x: motor.x - 15, y: motor.y - 30, component: motor, isTerminal: true }
    );

    simulator.addWire(
        { componentId: 'motor1', terminal: 'negative', x: motor.x - 15, y: motor.y + 30, component: motor, isTerminal: true },
        { componentId: null, terminal: null, x: 485, y: 400, component: null, isTerminal: false }
    );

    simulator.addWire(
        { componentId: null, terminal: null, x: 485, y: 400, component: null, isTerminal: false },
        { componentId: null, terminal: null, x: 150, y: 400, component: null, isTerminal: false }
    );

    simulator.addWire(
        { componentId: null, terminal: null, x: 150, y: 400, component: null, isTerminal: false },
        { componentId: 'gnd1', terminal: 'ground', x: ground.x, y: ground.y - 20, component: ground, isTerminal: true }
    );

    simulator.addWire(
        { componentId: 'gnd1', terminal: 'ground', x: ground.x, y: ground.y - 20, component: ground, isTerminal: true },
        { componentId: 'bat1', terminal: 'negative', x: battery.x + 24, y: battery.y - 2, component: battery, isTerminal: true }
    );

    updatePropertiesPanel();
    showNotification('Motor con Hélice cargado - El motor hace girar la hélice cuando el circuito está activo', 'success');
    render();
}

function loadMixedCircuitExample() {
    simulator.clear();
    selectedComponent = null;
    simulationResults = null;

    // Batería 9V
    const battery = createComponent('battery9v', 100, 300);
    battery.id = 'bat1';
    simulator.addComponent(battery);

    // Interruptor principal
    const switch1 = createComponent('switch', 250, 250);
    switch1.id = 'sw1';
    switch1.isOpen = false;
    simulator.addComponent(switch1);

    // Resistencia en serie
    const resistor1 = createComponent('resistor', 450, 250);
    resistor1.id = 'r1';
    resistor1.resistance = 100;
    resistor1.bands = computeResistorBands(100);
    simulator.addComponent(resistor1);

    // LED 1 (rama paralela 1)
    const led1 = createComponent('led', 650, 200);
    led1.id = 'led1';
    led1.color = '#FF00FF'; // Magenta
    simulator.addComponent(led1);

    // Bombilla (rama paralela 2)
    const bulb = createComponent('bulb', 650, 350);
    bulb.id = 'bulb1';
    simulator.addComponent(bulb);

    // Tierra
    const ground = createComponent('ground', 100, 450);
    ground.id = 'gnd1';
    simulator.addComponent(ground);

    // Cables
    // Batería a interruptor
    simulator.addWire(
        { componentId: 'bat1', terminal: 'positive', x: battery.x - 24, y: battery.y - 12, component: battery, isTerminal: true },
        { componentId: null, terminal: null, x: 200, y: 250, component: null, isTerminal: false }
    );

    simulator.addWire(
        { componentId: null, terminal: null, x: 200, y: 250, component: null, isTerminal: false },
        { componentId: 'sw1', terminal: 'A', x: switch1.x - 35, y: switch1.y, component: switch1, isTerminal: true }
    );

    // Interruptor a resistencia
    simulator.addWire(
        { componentId: 'sw1', terminal: 'B', x: switch1.x + 35, y: switch1.y, component: switch1, isTerminal: true },
        { componentId: null, terminal: null, x: 350, y: 250, component: null, isTerminal: false }
    );

    simulator.addWire(
        { componentId: null, terminal: null, x: 350, y: 250, component: null, isTerminal: false },
        { componentId: 'r1', terminal: 'A', x: resistor1.x - 35, y: resistor1.y, component: resistor1, isTerminal: true }
    );

    // Resistencia a nodo paralelo
    simulator.addWire(
        { componentId: 'r1', terminal: 'B', x: resistor1.x + 35, y: resistor1.y, component: resistor1, isTerminal: true },
        { componentId: null, terminal: null, x: 550, y: 250, component: null, isTerminal: false }
    );

    // Ramas paralelas
    simulator.addWire(
        { componentId: null, terminal: null, x: 550, y: 250, component: null, isTerminal: false },
        { componentId: null, terminal: null, x: 550, y: 200, component: null, isTerminal: false }
    );

    simulator.addWire(
        { componentId: null, terminal: null, x: 550, y: 200, component: null, isTerminal: false },
        { componentId: 'led1', terminal: 'anode', x: led1.x, y: led1.y - 25, component: led1, isTerminal: true }
    );

    simulator.addWire(
        { componentId: null, terminal: null, x: 550, y: 250, component: null, isTerminal: false },
        { componentId: null, terminal: null, x: 550, y: 350, component: null, isTerminal: false }
    );

    simulator.addWire(
        { componentId: null, terminal: null, x: 550, y: 350, component: null, isTerminal: false },
        { componentId: 'bulb1', terminal: 'A', x: bulb.x - 25, y: bulb.y, component: bulb, isTerminal: true }
    );

    // Retorno de ramas paralelas
    simulator.addWire(
        { componentId: 'led1', terminal: 'cathode', x: led1.x, y: led1.y + 25, component: led1, isTerminal: true },
        { componentId: null, terminal: null, x: 750, y: 200, component: null, isTerminal: false }
    );

    simulator.addWire(
        { componentId: null, terminal: null, x: 750, y: 200, component: null, isTerminal: false },
        { componentId: null, terminal: null, x: 750, y: 450, component: null, isTerminal: false }
    );

    simulator.addWire(
        { componentId: 'bulb1', terminal: 'B', x: bulb.x + 25, y: bulb.y, component: bulb, isTerminal: true },
        { componentId: null, terminal: null, x: 750, y: 350, component: null, isTerminal: false }
    );

    simulator.addWire(
        { componentId: null, terminal: null, x: 750, y: 350, component: null, isTerminal: false },
        { componentId: null, terminal: null, x: 750, y: 450, component: null, isTerminal: false }
    );

    // Cerrar circuito
    simulator.addWire(
        { componentId: null, terminal: null, x: 750, y: 450, component: null, isTerminal: false },
        { componentId: 'gnd1', terminal: 'ground', x: ground.x, y: ground.y - 20, component: ground, isTerminal: true }
    );

    simulator.addWire(
        { componentId: 'gnd1', terminal: 'ground', x: ground.x, y: ground.y - 20, component: ground, isTerminal: true },
        { componentId: 'bat1', terminal: 'negative', x: battery.x + 24, y: battery.y - 2, component: battery, isTerminal: true }
    );

    updatePropertiesPanel();
    showNotification('Circuito Mixto cargado - Resistencia en serie + LED y Bombilla en paralelo', 'success');
    render();
}

function loadCapacitorCircuitExample() {
    simulator.clear();
    selectedComponent = null;
    simulationResults = null;

    // Batería
    const battery = createComponent('battery', 150, 250);
    battery.id = 'bat1';
    simulator.addComponent(battery);

    // Resistencia
    const resistor = createComponent('resistor', 350, 250);
    resistor.id = 'r1';
    resistor.resistance = 1000;
    resistor.bands = computeResistorBands(1000);
    simulator.addComponent(resistor);

    // Capacitor
    const capacitor = createComponent('capacitor', 550, 250);
    capacitor.id = 'cap1';
    capacitor.capacitance = 1000; // 1000 µF
    simulator.addComponent(capacitor);

    // LED indicador
    const led = createComponent('led', 700, 250);
    led.id = 'led1';
    led.color = '#00FFFF'; // Cyan
    led.rotation = Math.PI / 2;
    simulator.addComponent(led);

    // Tierra
    const ground = createComponent('ground', 150, 400);
    ground.id = 'gnd1';
    simulator.addComponent(ground);

    // Cables
    simulator.addWire(
        { componentId: 'bat1', terminal: 'positive', x: battery.x - 20, y: battery.y - 12, component: battery, isTerminal: true },
        { componentId: 'r1', terminal: 'A', x: resistor.x - 35, y: resistor.y, component: resistor, isTerminal: true }
    );

    simulator.addWire(
        { componentId: 'r1', terminal: 'B', x: resistor.x + 35, y: resistor.y, component: resistor, isTerminal: true },
        { componentId: 'cap1', terminal: 'A', x: capacitor.x - 25, y: capacitor.y, component: capacitor, isTerminal: true }
    );

    simulator.addWire(
        { componentId: 'cap1', terminal: 'A', x: capacitor.x - 25, y: capacitor.y, component: capacitor, isTerminal: true },
        { componentId: null, terminal: null, x: 525, y: 200, component: null, isTerminal: false }
    );

    simulator.addWire(
        { componentId: null, terminal: null, x: 525, y: 200, component: null, isTerminal: false },
        { componentId: 'led1', terminal: 'anode', x: led.x - 25, y: led.y, component: led, isTerminal: true }
    );

    simulator.addWire(
        { componentId: 'led1', terminal: 'cathode', x: led.x + 25, y: led.y, component: led, isTerminal: true },
        { componentId: null, terminal: null, x: 750, y: 250, component: null, isTerminal: false }
    );

    simulator.addWire(
        { componentId: null, terminal: null, x: 750, y: 250, component: null, isTerminal: false },
        { componentId: null, terminal: null, x: 750, y: 400, component: null, isTerminal: false }
    );

    simulator.addWire(
        { componentId: 'cap1', terminal: 'B', x: capacitor.x + 25, y: capacitor.y, component: capacitor, isTerminal: true },
        { componentId: null, terminal: null, x: 575, y: 400, component: null, isTerminal: false }
    );

    simulator.addWire(
        { componentId: null, terminal: null, x: 575, y: 400, component: null, isTerminal: false },
        { componentId: null, terminal: null, x: 750, y: 400, component: null, isTerminal: false }
    );

    simulator.addWire(
        { componentId: null, terminal: null, x: 750, y: 400, component: null, isTerminal: false },
        { componentId: 'gnd1', terminal: 'ground', x: ground.x, y: ground.y - 20, component: ground, isTerminal: true }
    );

    simulator.addWire(
        { componentId: 'gnd1', terminal: 'ground', x: ground.x, y: ground.y - 20, component: ground, isTerminal: true },
        { componentId: 'bat1', terminal: 'negative', x: battery.x + 20, y: battery.y - 2, component: battery, isTerminal: true }
    );

    updatePropertiesPanel();
    showNotification('Circuito con Capacitor cargado - El capacitor almacena energía', 'success');
    render();
}

function loadBulbCircuitExample() {
    simulator.clear();
    selectedComponent = null;
    simulationResults = null;

    // Batería 9V
    const battery = createComponent('battery9v', 150, 300);
    battery.id = 'bat1';
    simulator.addComponent(battery);

    // Interruptor 1
    const switch1 = createComponent('switch', 300, 200);
    switch1.id = 'sw1';
    switch1.isOpen = false;
    simulator.addComponent(switch1);

    // Interruptor 2
    const switch2 = createComponent('switch', 300, 400);
    switch2.id = 'sw2';
    switch2.isOpen = false;
    simulator.addComponent(switch2);

    // Bombilla 1
    const bulb1 = createComponent('bulb', 550, 200);
    bulb1.id = 'bulb1';
    simulator.addComponent(bulb1);

    // Bombilla 2
    const bulb2 = createComponent('bulb', 550, 400);
    bulb2.id = 'bulb2';
    simulator.addComponent(bulb2);

    // Tierra
    const ground = createComponent('ground', 150, 500);
    ground.id = 'gnd1';
    simulator.addComponent(ground);

    // Cables
    simulator.addWire(
        { componentId: 'bat1', terminal: 'positive', x: battery.x - 24, y: battery.y - 12, component: battery, isTerminal: true },
        { componentId: null, terminal: null, x: 200, y: 288, component: null, isTerminal: false }
    );

    // A interruptor 1
    simulator.addWire(
        { componentId: null, terminal: null, x: 200, y: 288, component: null, isTerminal: false },
        { componentId: null, terminal: null, x: 200, y: 200, component: null, isTerminal: false }
    );

    simulator.addWire(
        { componentId: null, terminal: null, x: 200, y: 200, component: null, isTerminal: false },
        { componentId: 'sw1', terminal: 'A', x: switch1.x - 35, y: switch1.y, component: switch1, isTerminal: true }
    );

    // A interruptor 2
    simulator.addWire(
        { componentId: null, terminal: null, x: 200, y: 288, component: null, isTerminal: false },
        { componentId: null, terminal: null, x: 200, y: 400, component: null, isTerminal: false }
    );

    simulator.addWire(
        { componentId: null, terminal: null, x: 200, y: 400, component: null, isTerminal: false },
        { componentId: 'sw2', terminal: 'A', x: switch2.x - 35, y: switch2.y, component: switch2, isTerminal: true }
    );

    // Interruptores a bombillas
    simulator.addWire(
        { componentId: 'sw1', terminal: 'B', x: switch1.x + 35, y: switch1.y, component: switch1, isTerminal: true },
        { componentId: null, terminal: null, x: 450, y: 200, component: null, isTerminal: false }
    );

    simulator.addWire(
        { componentId: null, terminal: null, x: 450, y: 200, component: null, isTerminal: false },
        { componentId: 'bulb1', terminal: 'A', x: bulb1.x - 25, y: bulb1.y, component: bulb1, isTerminal: true }
    );

    simulator.addWire(
        { componentId: 'sw2', terminal: 'B', x: switch2.x + 35, y: switch2.y, component: switch2, isTerminal: true },
        { componentId: null, terminal: null, x: 450, y: 400, component: null, isTerminal: false }
    );

    simulator.addWire(
        { componentId: null, terminal: null, x: 450, y: 400, component: null, isTerminal: false },
        { componentId: 'bulb2', terminal: 'A', x: bulb2.x - 25, y: bulb2.y, component: bulb2, isTerminal: true }
    );

    // Retorno de bombillas
    simulator.addWire(
        { componentId: 'bulb1', terminal: 'B', x: bulb1.x + 25, y: bulb1.y, component: bulb1, isTerminal: true },
        { componentId: null, terminal: null, x: 650, y: 200, component: null, isTerminal: false }
    );

    simulator.addWire(
        { componentId: null, terminal: null, x: 650, y: 200, component: null, isTerminal: false },
        { componentId: null, terminal: null, x: 650, y: 500, component: null, isTerminal: false }
    );

    simulator.addWire(
        { componentId: 'bulb2', terminal: 'B', x: bulb2.x + 25, y: bulb2.y, component: bulb2, isTerminal: true },
        { componentId: null, terminal: null, x: 650, y: 400, component: null, isTerminal: false }
    );

    simulator.addWire(
        { componentId: null, terminal: null, x: 650, y: 400, component: null, isTerminal: false },
        { componentId: null, terminal: null, x: 650, y: 500, component: null, isTerminal: false }
    );

    // Cerrar circuito
    simulator.addWire(
        { componentId: null, terminal: null, x: 650, y: 500, component: null, isTerminal: false },
        { componentId: 'gnd1', terminal: 'ground', x: ground.x, y: ground.y - 20, component: ground, isTerminal: true }
    );

    simulator.addWire(
        { componentId: 'gnd1', terminal: 'ground', x: ground.x, y: ground.y - 20, component: ground, isTerminal: true },
        { componentId: 'bat1', terminal: 'negative', x: battery.x + 24, y: battery.y - 2, component: battery, isTerminal: true }
    );

    updatePropertiesPanel();
    showNotification('Control de Bombillas cargado - Usa los interruptores para controlar cada bombilla', 'success');
    render();
}

function loadShortCircuitExample() {
    if (!confirm('⚠️ Este ejemplo creará un CORTOCIRCUITO para demostración educativa. ¿Continuar?')) {
        return;
    }

    simulator.clear();
    selectedComponent = null;
    simulationResults = null;

    // Batería
    const battery = createComponent('battery9v', 300, 300);
    battery.id = 'bat1';
    simulator.addComponent(battery);

    // Tierra
    const ground = createComponent('ground', 300, 450);
    ground.id = 'gnd1';
    simulator.addComponent(ground);

    // Cable directo de positivo a negativo (¡CORTOCIRCUITO!)
    simulator.addWire(
        { componentId: 'bat1', terminal: 'positive', x: battery.x - 24, y: battery.y - 12, component: battery, isTerminal: true },
        { componentId: null, terminal: null, x: 200, y: 288, component: null, isTerminal: false }
    );

    simulator.addWire(
        { componentId: null, terminal: null, x: 200, y: 288, component: null, isTerminal: false },
        { componentId: null, terminal: null, x: 200, y: 298, component: null, isTerminal: false }
    );

    simulator.addWire(
        { componentId: null, terminal: null, x: 200, y: 298, component: null, isTerminal: false },
        { componentId: 'bat1', terminal: 'negative', x: battery.x + 24, y: battery.y - 2, component: battery, isTerminal: true }
    );

    // Tierra conectada
    simulator.addWire(
        { componentId: 'gnd1', terminal: 'ground', x: ground.x, y: ground.y - 20, component: ground, isTerminal: true },
        { componentId: 'bat1', terminal: 'negative', x: battery.x + 24, y: battery.y - 2, component: battery, isTerminal: true }
    );

    updatePropertiesPanel();
    showNotification('⚠️ CORTOCIRCUITO cargado - ¡Observa la explosión al simular!', 'warning');
    render();
}

function showNotification(message, type = 'info') {
    const container = document.getElementById('notificationContainer');
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;

    container.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'slideIn 0.3s ease-out reverse';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// ===== SISTEMA DE EXPLOSIONES PARA CORTOCIRCUITOS =====

class Explosion {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.particles = [];
        this.age = 0;
        this.maxAge = 40; // Reducido para mejor rendimiento
        this.shockwave = { radius: 0, maxRadius: 80 };

        // Crear menos partículas para mejor rendimiento
        const numParticles = 15; // Reducido de 30
        for (let i = 0; i < numParticles; i++) {
            const angle = (Math.PI * 2 * i) / numParticles;
            const speed = 2 + Math.random() * 3;
            this.particles.push({
                x: 0,
                y: 0,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                size: 4 + Math.random() * 4,
                color: this.getRandomExplosionColor(),
                alpha: 1
            });
        }

        // Agregar menos chispas
        for (let i = 0; i < 8; i++) { // Reducido de 15
            const angle = Math.random() * Math.PI * 2;
            const speed = 3 + Math.random() * 4;
            this.particles.push({
                x: 0,
                y: 0,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                size: 2,
                color: '#FFD700',
                alpha: 1,
                isSpark: true
            });
        }
    }

    getRandomExplosionColor() {
        const colors = ['#FF4500', '#FF6347', '#FFA500', '#FF0000'];
        return colors[Math.floor(Math.random() * colors.length)];
    }

    update() {
        this.age++;
        this.shockwave.radius = (this.age / this.maxAge) * this.shockwave.maxRadius;

        // Actualizar partículas (optimizado)
        for (let i = 0; i < this.particles.length; i++) {
            const p = this.particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.15; // Gravedad reducida
            p.vx *= 0.97; // Fricción
            p.alpha = 1 - (this.age / this.maxAge);
        }
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);

        // Dibujar onda de choque (simplificada)
        if (this.age < 15) {
            const shockAlpha = 1 - (this.age / 15);
            ctx.beginPath();
            ctx.arc(0, 0, this.shockwave.radius, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(255, 69, 0, ${shockAlpha * 0.5})`;
            ctx.lineWidth = 4;
            ctx.stroke();
        }

        // Dibujar flash central (simplificada)
        if (this.age < 8) {
            const flashSize = 25 - (this.age * 3);
            const flashAlpha = 1 - (this.age / 8);

            ctx.fillStyle = `rgba(255, 200, 0, ${flashAlpha * 0.8})`;
            ctx.beginPath();
            ctx.arc(0, 0, flashSize, 0, Math.PI * 2);
            ctx.fill();
        }

        // Dibujar partículas (optimizado)
        for (let i = 0; i < this.particles.length; i++) {
            const p = this.particles[i];
            ctx.globalAlpha = p.alpha;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
        }

        // Dibujar emoji "BOOM" en los primeros frames
        if (this.age < 12) {
            const textAlpha = 1 - (this.age / 12);
            const textSize = 24 + (this.age * 1.5);

            ctx.globalAlpha = textAlpha;
            ctx.font = `bold ${textSize}px Arial`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#FF0000';
            ctx.fillText('💥', 0, -40);
        }

        ctx.restore();
    }

    isDead() {
        return this.age >= this.maxAge;
    }
}

function createExplosion(x, y) {
    explosions.push(new Explosion(x, y));
}

function updateExplosions() {
    // Limitar el número máximo de explosiones para evitar congelamiento
    if (explosions.length > 5) {
        explosions = explosions.slice(-5); // Mantener solo las últimas 5
    }

    // Actualizar y eliminar explosiones muertas
    for (let i = explosions.length - 1; i >= 0; i--) {
        explosions[i].update();
        if (explosions[i].isDead()) {
            explosions.splice(i, 1);
        }
    }
}

function drawExplosions() {
    if (explosions.length === 0) return;

    ctx.save();
    ctx.setTransform(zoom, 0, 0, zoom, pan.x, pan.y);

    for (let i = 0; i < explosions.length; i++) {
        explosions[i].draw(ctx);
    }

    ctx.restore();
}

// === NUEVAS FUNCIONES: C   LCULO DE BANDAS PARA RESISTENCIAS ===

function computeResistorBands(resistance) {
    // Mapea dígitos y multiplicadores a colores
    const digitColors = ['#000000', '#8B4513', '#FF0000', '#FF9800', '#FFEB3B', '#4CAF50', '#2196F3', '#9C27B0', '#9E9E9E', '#FFFFFF'];
    const multiplierColors = {
        '-2': '#C0C0C0', // Plata 10^-2
        '-1': '#D4AF37', // Oro 10^-1 (usar tono dorado)
        '0': '#000000',
        '1': '#8B4513',
        '2': '#FF0000',
        '3': '#FF9800',
        '4': '#FFEB3B',
        '5': '#4CAF50',
        '6': '#2196F3',
        '7': '#9C27B0',
        '8': '#9E9E9E',
        '9': '#FFFFFF'
    };
    const toleranceColor = '#D4AF37'; // Por defecto 5% (oro)

    let R = Number(resistance);
    if (!isFinite(R) || R <= 0) {
        // Valor inválido -> devolver bandas por defecto (100Ω ±5%)
        return [digitColors[1], digitColors[0], multiplierColors['2'], toleranceColor];
    }

    // Intentar encontrar un exponente entre -2 y 9 tal que sig esté entre 10 y 99
    for (let exp = -2; exp <= 9; exp++) {
        const sig = R / Math.pow(10, exp);
        if (sig >= 10 && sig < 100) {
            let sigRounded = Math.round(sig);
            // Manejar caso donde redondeo produce 100
            if (sigRounded === 100) {
                sigRounded = 10;
                exp += 1;
            }
            const d1 = Math.floor(sigRounded / 10);
            const d2 = sigRounded % 10;
            const mColor = multiplierColors[String(exp)] || multiplierColors['0'];
            const band1 = digitColors[d1] || digitColors[0];
            const band2 = digitColors[d2] || digitColors[0];
            return [band1, band2, mColor, toleranceColor];
        }
    }

    // Si no encontramos, fallback: tomar los dos primeros dígitos y calcular exponent grande
    const str = String(Math.round(R));
    const firstTwo = str.slice(0, 2).padEnd(2, '0');
    const d1 = parseInt(firstTwo[0], 10);
    const d2 = parseInt(firstTwo[1], 10);
    const exp = str.length - 2;
    const mColor = multiplierColors[String(exp)] || multiplierColors['0'];
    return [digitColors[d1] || digitColors[0], digitColors[d2] || digitColors[0], mColor, toleranceColor];
}

// Helper: convertir hex (#RRGGBB) a rgba(r,g,b,a)
function hexToRGBA(hex, alpha = 1) {
    if (!hex) return `rgba(0,0,0,${alpha})`;
    const h = hex.replace('#', '');
    if (h.length === 3) {
        const r = parseInt(h[0] + h[0], 16);
        const g = parseInt(h[1] + h[1], 16);
        const b = parseInt(h[2] + h[2], 16);
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
    const r = parseInt(h.substring(0,2), 16);
    const g = parseInt(h.substring(2,4), 16);
    const b = parseInt(h.substring(4,6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

