const CircuitSimulator = require('./circuit-simulator');

const sim = new CircuitSimulator();

// Agregar batería y tierra
const batt = { type: 'battery', voltage: 5, x: 50, y: 50 };
const gnd = { type: 'ground', x: 10, y: 10 };
const motor = { type: 'motor', x: 100, y: 100 };
const prop = { type: 'propeller', x: 105, y: 90 };

sim.addComponent(batt);
sim.addComponent(gnd);
sim.addComponent(motor);
sim.addComponent(prop);

// Conectar motor y propeller via proximity (simulate attachment)
prop.attachedToMotorId = motor.id;

// Run analysis
const res = sim.analyzeCircuit();
console.log('Simulation valid:', res.valid);
console.log('Total current (A):', res.totalCurrent);
console.log('Motor running:', motor.isRunning, 'speed:', motor.speed);
console.log('Propeller isSpinning:', prop.isSpinning, 'rotationSpeed:', prop.rotationSpeed);

// Also test connecting via wire
// Create wire from motor terminal to prop terminal
const motorTerm = { componentId: motor.id, terminal: 'positive', x: motor.x, y: motor.y };
const propTerm = { componentId: prop.id, terminal: 'motor', x: prop.x, y: prop.y };
const wire = sim.addWire(motorTerm, propTerm);
console.log('After addWire, prop attachedToMotorId:', prop.attachedToMotorId);

const res2 = sim.analyzeCircuit();
console.log('After wiring - Motor running:', motor.isRunning, 'Prop spinning:', prop.isSpinning, 'prop.rotationSpeed:', prop.rotationSpeed);

// Remove wire and test cleanup
sim.removeWire(wire.id);
console.log('After removeWire, prop.attachedToMotorId:', prop.attachedToMotorId);
const res3 = sim.analyzeCircuit();
console.log('Final - Motor running:', motor.isRunning, 'Prop spinning:', prop.isSpinning);

