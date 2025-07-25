/**
 * Satellite Simulator
 * 
 * Architecture:
 * - SatelliteSimulator.ts - Main coordinator
 * - TLEManager.ts - TLE data management  
 * - PositionCalculator.ts - Orbital mechanics
 * - TelemetryGenerator.ts - Telemetry simulation
 * - SocketManager.ts - WebSocket communication
 */

export { SatelliteSimulator } from './SatelliteSimulator.js';
export { TLEManager } from './TLEManager.js';
export { 
  updateSatellitePosition,
  calculateDynamicOrbitalPath,
  calculateSunPosition,
  getOrbitalParameters,
  isInSunlight,
  calculateOrbitalVelocity,
  calculateGroundTrack
} from './PositionCalculator.js';
export { TelemetryGenerator } from './TelemetryGenerator.js';
export { SocketManager } from './SocketManager.js';