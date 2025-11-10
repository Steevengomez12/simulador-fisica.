const CircuitSimulator = require('./circuit-simulator');

const sim = new CircuitSimulator();

// Agregar batería 9V y tierra
const batt = { type: 'battery9v', voltage: 9, x: 50, y: 50 };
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
console.log('9V Simulation valid:', res.valid);
console.log('Total current (A):', res.totalCurrent);
console.log('Motor running:', motor.isRunning, 'speed:', motor.speed);
console.log('Propeller isSpinning:', prop.isSpinning, 'rotationSpeed:', prop.rotationSpeed);

