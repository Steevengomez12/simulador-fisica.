// =====================================================
// Circuit Simulator Engine
// Maneja la física y simulación de circuitos eléctricos
// =====================================================

class CircuitSimulator {
    constructor() {
        this.components = [];
        this.wires = [];
        this.nodes = [];
        this.simulationRunning = false;
    }

    // ===== ANÁLISIS DE CIRCUITOS =====

    analyzeCircuit() {
        const results = {
            valid: true,
            errors: [],
            warnings: [],
            voltages: {},
            currents: {},
            powers: {},
            shortCircuits: []
        };

        // Verificar componentes básicos
        const batteries = this.components.filter(c => c.type === 'battery' || c.type === 'battery9v');
        const grounds = this.components.filter(c => c.type === 'ground');

        if (batteries.length === 0) {
            results.valid = false;
            results.errors.push('El circuito necesita al menos una fuente de voltaje');
            return results;
        }

        if (grounds.length === 0) {
            results.valid = false;
            results.errors.push('El circuito necesita al menos una conexión a tierra');
            return results;
        }

        // Construir grafo de conexiones
        const graph = this.buildConnectionGraph();


        // Detectar cortocircuitos
        const shortcuts = this.detectShortCircuits(graph);
        if (shortcuts.length > 0) {
            results.valid = false;
            results.shortCircuits = shortcuts;
            results.errors.push(`¡PELIGRO! Cortocircuito detectado en ${shortcuts.length} ubicación(es)`);
            // Guardar ubicaciones para animación de explosión
            results.explosionPoints = shortcuts.map(sc => {
                const battery = this.components.find(c => c.id === sc.battery);
                return battery ? { x: battery.x, y: battery.y } : null;
            }).filter(p => p !== null);
            return results;
        }

        // Verificar conectividad
        if (!this.checkConnectivity(graph)) {
            results.warnings.push('Algunos componentes no están conectados al circuito principal');
        }

        // Calcular voltajes y corrientes usando Ley de Ohm
        try {
            const calculations = this.calculateCircuit(graph);
            results.voltages = calculations.voltages;
            results.currents = calculations.currents;
            results.powers = calculations.powers;
            results.totalCurrent = calculations.totalCurrent;
            results.totalPower = calculations.totalPower;
            results.equivalentResistance = calculations.equivalentResistance;
        } catch (error) {
            results.valid = false;
            results.errors.push(`Error en cálculos: ${error.message}`);
        }

        return results;
    }

    buildConnectionGraph() {
        const graph = {
            nodes: new Map(),
            edges: []
        };

        // Crear nodos para cada terminal de componente
        this.components.forEach(component => {
            if (component.type !== 'ground') {
                graph.nodes.set(`${component.id}_A`, {
                    componentId: component.id,
                    terminal: 'A',
                    component: component,
                    voltage: null
                });
                graph.nodes.set(`${component.id}_B`, {
                    componentId: component.id,
                    terminal: 'B',
                    component: component,
                    voltage: null
                });
            } else {
                graph.nodes.set(`${component.id}_ground`, {
                    componentId: component.id,
                    terminal: 'ground',
                    component: component,
                    voltage: 0 // Tierra es referencia 0V
                });
            }
        });

        // Agregar conexiones (cables)
        this.wires.forEach(wire => {
            graph.edges.push({
                from: `${wire.from.componentId}_${wire.from.terminal}`,
                to: `${wire.to.componentId}_${wire.to.terminal}`,
                wire: wire
            });
        });

        return graph;
    }

    detectShortCircuits(graph) {
        const shortcuts = [];

        // Buscar conexiones directas entre polos de batería
        this.components.forEach(battery => {
            if (battery.type !== 'battery') return;

            const posNode = `${battery.id}_A`;
            const negNode = `${battery.id}_B`;

            // Verificar si hay un camino directo sin resistencia
            const path = this.findPath(graph, posNode, negNode, new Set());
            if (path && path.length > 0) {
                const hasResistance = path.some(nodeId => {
                    const node = graph.nodes.get(nodeId);
                    return node && node.component.type === 'resistor';
                });

                if (!hasResistance) {
                    shortcuts.push({
                        battery: battery.id,
                        path: path
                    });
                }
            }
        });

        return shortcuts;
    }

    findPath(graph, start, end, visited) {
        if (start === end) return [start];
        if (visited.has(start)) return null;

        visited.add(start);

        // Encontrar conexiones desde este nodo
        const connections = graph.edges.filter(e =>
            e.from === start || e.to === start
        );

        for (const conn of connections) {
            const next = conn.from === start ? conn.to : conn.from;
            const path = this.findPath(graph, next, end, new Set(visited));
            if (path) {
                return [start, ...path];
            }
        }

        return null;
    }

    checkConnectivity(graph) {
        if (graph.nodes.size === 0) return false;

        const visited = new Set();
        const start = Array.from(graph.nodes.keys())[0];

        this.dfs(graph, start, visited);

        return visited.size === graph.nodes.size;
    }

    dfs(graph, nodeId, visited) {
        visited.add(nodeId);

        const connections = graph.edges.filter(e =>
            e.from === nodeId || e.to === nodeId
        );

        connections.forEach(conn => {
            const next = conn.from === nodeId ? conn.to : conn.from;
            if (!visited.has(next)) {
                this.dfs(graph, next, visited);
            }
        });
    }


    calculateCircuit() {
        const results = {
            voltages: {},
            currents: {},
            powers: {},
            totalCurrent: 0,
            totalPower: 0,
            equivalentResistance: 0
        };

        // Obtener todos los componentes por tipo
        const batteries = this.components.filter(c => c.type === 'battery' || c.type === 'battery9v');
        const resistors = this.components.filter(c => c.type === 'resistor');
        const capacitors = this.components.filter(c => c.type === 'capacitor');
        const leds = this.components.filter(c => c.type === 'led');
        const bulbs = this.components.filter(c => c.type === 'bulb');
        const motors = this.components.filter(c => c.type === 'motor');
        const propellers = this.components.filter(c => c.type === 'propeller');
        const switches = this.components.filter(c => c.type === 'switch');

        // Verificar si hay interruptores abiertos (circuito abierto)
        const hasOpenSwitch = switches.some(sw => sw.isOpen);
        if (hasOpenSwitch) {
            // Circuito abierto - sin corriente
            switches.forEach(sw => {
                results.voltages[sw.id] = 0;
                results.currents[sw.id] = 0;
                results.powers[sw.id] = 0;
            });
            leds.forEach(led => led.isOn = false);
            bulbs.forEach(bulb => {
                bulb.isOn = false;
                bulb.brightness = 0;
            });
            motors.forEach(motor => {
                motor.isRunning = false;
                motor.speed = 0;
            });
            propellers.forEach(prop => {
                prop.isSpinning = false;
                prop.rotationSpeed = 0;
            });
            return results;
        }

        // Para simplicidad, asumimos circuitos serie/paralelo simples
        // Calcular resistencia equivalente
        let totalResistance = 0;

        resistors.forEach(r => {
            totalResistance += parseFloat(r.resistance) || 100;
        });

        // LEDs tienen resistencia interna (~20 ohms) y caída de voltaje (~2V)
        leds.forEach(() => {
            totalResistance += 20;
        });

        // Bombillas tienen resistencia típica (~100 ohms para bombilla pequeña)
        bulbs.forEach(() => {
            totalResistance += 100;
        });

        // Motores tienen resistencia interna (~50 ohms típico para mini motor)
        motors.forEach(() => {
            totalResistance += 50;
        });

        // Hélices no tienen resistencia propia (son mecánicas)
        // Se conectan al motor, no al circuito eléctrico directamente

        // Interruptores cerrados tienen resistencia prácticamente 0
        switches.forEach(sw => {
            if (!sw.isOpen) {
                totalResistance += 0.01; // Resistencia mínima
            }
        });

        if (totalResistance === 0) {
            totalResistance = 0.001; // Evitar división por cero (cortocircuito)
        }

        results.equivalentResistance = totalResistance;

        // Calcular con la primera batería
        if (batteries.length > 0) {
            const battery = batteries[0];
            const voltage = parseFloat(battery.voltage) || 5;

            // Ley de Ohm: I = V / R
            const current = voltage / totalResistance;
            results.totalCurrent = current;
            results.totalPower = voltage * current;

            results.voltages[battery.id] = voltage;
            results.currents[battery.id] = current;
            results.powers[battery.id] = voltage * current;

            // Calcular voltaje y potencia en cada resistor
            resistors.forEach(r => {
                const resistance = parseFloat(r.resistance) || 100;
                const vDrop = current * resistance;
                results.voltages[r.id] = vDrop;
                results.currents[r.id] = current;
                results.powers[r.id] = vDrop * current;
            });

            // Calcular para LEDs
            leds.forEach(led => {
                const vDrop = 2.0; // Voltaje típico LED
                results.voltages[led.id] = vDrop;
                results.currents[led.id] = current;
                results.powers[led.id] = vDrop * current;
                led.isOn = current > 0.005; // LED se enciende con >5mA
            });

            // Calcular para bombillas
            bulbs.forEach(bulb => {
                const resistance = 100; // Resistencia típica de bombilla
                const vDrop = current * resistance;
                results.voltages[bulb.id] = vDrop;
                results.currents[bulb.id] = current;
                results.powers[bulb.id] = vDrop * current;

                // Bombilla se enciende con la misma corriente que un LED
                bulb.isOn = current > 0.005; // >5mA (igual que LED)
                // Brillo proporcional a la corriente (máximo 1.0)
                // Alcanza brillo máximo a 30mA para mejor visualización
                bulb.brightness = Math.min(current / 0.03, 1.0);
            });

            // Calcular para motores
            motors.forEach(motor => {
                const resistance = 50; // Resistencia típica de mini motor
                const vDrop = current * resistance;
                results.voltages[motor.id] = vDrop;
                results.currents[motor.id] = current;
                results.powers[motor.id] = vDrop * current;

                // Motor arranca con >10mA
                motor.isRunning = current > 0.01;

                // Velocidad proporcional a la corriente (que escala con el voltaje)
                // Velocidad máxima se alcanza alrededor de 50mA (ajustable)
                motor.speed = Math.min(current / 0.05, 1.0);

                // Si hay una hélice conectada, hacerla girar
                const connectedPropeller = this.findConnectedPropeller(motor);
                if (connectedPropeller) {
                    connectedPropeller.isSpinning = motor.isRunning && motor.speed > 0.001;
                    connectedPropeller.rotationSpeed = motor.speed;
                }
            });

            // Calcular para interruptores
            switches.forEach(sw => {
                if (!sw.isOpen) {
                    const vDrop = current * 0.01; // Caída mínima
                    results.voltages[sw.id] = vDrop;
                    results.currents[sw.id] = current;
                    results.powers[sw.id] = vDrop * current;
                } else {
                    results.voltages[sw.id] = 0;
                    results.currents[sw.id] = 0;
                    results.powers[sw.id] = 0;
                }
            });

            // Calcular para capacitores (análisis DC - actúan como circuito abierto)
            capacitors.forEach(c => {
                const capacitance = parseFloat(c.capacitance) || 100;
                // En DC estable, el capacitor está cargado
                results.voltages[c.id] = voltage;
                results.currents[c.id] = 0; // Sin corriente en estado estable DC
                results.powers[c.id] = 0;

                // Energía almacenada: E = 0.5 * C * V²
                c.storedEnergy = 0.5 * (capacitance / 1000000) * voltage * voltage;
            });

            // Apagar hélices que no estén conectadas a ningún motor activo
            propellers.forEach(prop => {
                let connectedToActiveMotor = false;
                for (let motor of motors) {
                    if (motor.isRunning) {
                        const connectedProp = this.findConnectedPropeller(motor);
                        if (connectedProp && connectedProp.id === prop.id) {
                            connectedToActiveMotor = true;
                            break;
                        }
                    }
                }
                if (!connectedToActiveMotor) {
                    prop.isSpinning = false;
                    prop.rotationSpeed = 0;
                }
            });
        }

        return results;
    }

    // ===== ANIMACIÓN DE CORRIENTE =====

    animateCurrentFlow(ctx, results) {
        if (!this.simulationRunning) return;

        // Animar flujo de electrones en los cables
        this.wires.forEach(wire => {
            const current = results.totalCurrent || 0;
            if (current > 0) {
                this.drawCurrentAnimation(ctx, wire, current);
            }
        });

        // Animar LEDs encendidos
        this.components.forEach(component => {
            if (component.type === 'led' && component.isOn) {
                this.drawLEDGlow(ctx, component);
            }
        });
    }

    drawCurrentAnimation(ctx, wire, current) {
        const speed = Math.min(current * 2, 10);
        const numParticles = Math.max(2, Math.floor(current * 10)); // Reducido para mejor rendimiento

        if (!wire.particles) {
            wire.particles = [];
            for (let i = 0; i < numParticles; i++) {
                wire.particles.push({
                    progress: i / numParticles,
                    speed: speed
                });
            }
        }

        wire.particles.forEach(particle => {
            particle.progress += particle.speed * 0.002; // Velocidad ajustada
            if (particle.progress > 1) particle.progress = 0;

            const x = wire.from.x + (wire.to.x - wire.from.x) * particle.progress;
            const y = wire.from.y + (wire.to.y - wire.from.y) * particle.progress;

            // Dibujar partícula sin sombra excesiva
            ctx.beginPath();
            ctx.arc(x, y, 3, 0, Math.PI * 2);
            ctx.fillStyle = '#FFA500'; // Naranja para las partículas
            ctx.fill();

            // Pequeño resplandor sutil
            ctx.beginPath();
            ctx.arc(x, y, 5, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255, 165, 0, 0.3)';
            ctx.fill();
        });
    }

    drawLEDGlow(ctx, led) {
        // El LED ya tiene su propio efecto de brillo en drawLED()
        // Esta función ya no es necesaria o se puede simplificar
        // para evitar dibujar resplandores duplicados
    }

    // ===== GESTIÓN DE COMPONENTES =====

    findConnectedPropeller(motor) {
        // Buscar hélice conectada a este motor a través de cables
        for (let wire of this.wires) {
            // Verificar si el cable conecta el motor con algo
            if ((wire.from.componentId === motor.id || wire.to.componentId === motor.id)) {
                // Encontrar el otro extremo
                const otherCompId = wire.from.componentId === motor.id ?
                                   wire.to.componentId : wire.from.componentId;

                // Verificar si es una hélice
                const otherComp = this.components.find(c => c.id === otherCompId);
                if (otherComp && otherComp.type === 'propeller') {
                    return otherComp;
                }
            }
        }

        // También buscar hélices vinculadas explícitamente por propiedad attachedToMotorId
        const propByAttachment = this.components.find(c => c.type === 'propeller' && c.attachedToMotorId === motor.id);
        if (propByAttachment) return propByAttachment;

        // También buscar hélices cercanas (dentro de 60px) como conexión física
        const propellers = this.components.filter(c => c.type === 'propeller');
        for (let prop of propellers) {
            const distance = Math.sqrt(
                Math.pow(motor.x - prop.x, 2) +
                Math.pow(motor.y - prop.y, 2)
            );
            // Si la hélice está cerca del motor (conexión física)
            if (distance < 60) {
                return prop;
            }
        }

        return null;
    }

    addComponent(component) {
        component.id = `comp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        this.components.push(component);
        return component;
    }

    removeComponent(componentId) {
        const index = this.components.findIndex(c => c.id === componentId);
        if (index !== -1) {
            this.components.splice(index, 1);
            // Remover solo cables conectados a este componente (no cables libres)
            this.wires = this.wires.filter(w => {
                const fromConnected = w.from.componentId && w.from.componentId === componentId;
                const toConnected = w.to.componentId && w.to.componentId === componentId;
                return !fromConnected && !toConnected;
            });
        }
    }

    addWire(from, to) {
        const wire = {
            id: `wire_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            from: from,
            to: to,
            particles: null
        };
        this.wires.push(wire);

        // Detectar si el nuevo cable conecta un motor con una hélice y marcar la hélice como adjunta
        try {
            const ends = [wire.from, wire.to];
            let motorComp = null;
            let propComp = null;

            ends.forEach(end => {
                if (end && end.componentId) {
                    const comp = this.components.find(c => c.id === end.componentId);
                    if (comp) {
                        if (comp.type === 'motor') motorComp = comp;
                        if (comp.type === 'propeller') propComp = comp;
                    }
                }
            });

            if (motorComp && propComp) {
                // Marcar la hélice como conectada al motor
                propComp.attachedToMotorId = motorComp.id;
            }
        } catch (e) {
            // No bloquear en caso de error
            console.warn('Error al procesar addWire attachment:', e);
        }

        return wire;
    }

    removeWire(wireId) {
        const index = this.wires.findIndex(w => w.id === wireId);
        if (index !== -1) {
            // Antes de eliminar, comprobar si el cable que vamos a quitar era el que conectaba motor-hélice
            const wire = this.wires[index];
            try {
                const ends = [wire.from, wire.to];
                let motorComp = null;
                let propComp = null;

                ends.forEach(end => {
                    if (end && end.componentId) {
                        const comp = this.components.find(c => c.id === end.componentId);
                        if (comp) {
                            if (comp.type === 'motor') motorComp = comp;
                            if (comp.type === 'propeller') propComp = comp;
                        }
                    }
                });

                if (motorComp && propComp) {
                    // Comprobar si existen otros cables que aún conecten ambas
                    const stillConnected = this.wires.some(w => {
                        if (w.id === wire.id) return false; // ignorar el que vamos a borrar
                        const ids = [w.from.componentId, w.to.componentId];
                        return ids.includes(motorComp.id) && ids.includes(propComp.id);
                    });

                    if (!stillConnected) {
                        // Quitar la marca de adjunto
                        if (propComp.attachedToMotorId === motorComp.id) {
                            delete propComp.attachedToMotorId;
                        }
                    }
                }
            } catch (e) {
                console.warn('Error al procesar removeWire cleanup:', e);
            }

            this.wires.splice(index, 1);
        }
    }

    getComponentAt(x, y, tolerance = 20) {
        return this.components.find(c => {
            const dx = c.x - x;
            const dy = c.y - y;
            return Math.sqrt(dx * dx + dy * dy) < tolerance;
        });
    }

    clear() {
        this.components = [];
        this.wires = [];
        this.nodes = [];
        this.simulationRunning = false;
    }

    startSimulation() {
        this.simulationRunning = true;
    }

    stopSimulation() {
        this.simulationRunning = false;
        // Limpiar partículas
        this.wires.forEach(wire => {
            wire.particles = null;
        });
    }
}

// Exportar para uso en otros archivos
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CircuitSimulator;
}
