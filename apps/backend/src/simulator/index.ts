/**
 * Satellite Simulator - Modular Architecture
 * 
 * This index file exports all components of the satellite simulator.
 * 
 * Components:
 * - SatelliteSimulator: Main coordinator
 * - TLEManager: TLE data management
 * - PositionCalculator: Orbital mechanics
 * - TelemetryGenerator: System telemetry simulation
 * - SocketManager: WebSocket communication
 * 
 * Usage:
 * ```typescript
 * import { SatelliteSimulator } from './simulator';
 * // or
 * import { TLEManager, PositionCalculator } from './simulator';
 * ```
 */

// Main simulator (recommended for most use cases)
export { SatelliteSimulator } from './SatelliteSimulator.js';

// Individual components (for advanced use cases or testing)
export { TLEManager, type TLEItem, type TLEValidationResult } from './TLEManager.js';
export { 
  updateSatellitePosition,
  calculateDynamicOrbitalPath,
  calculateSunPosition,
  getOrbitalParameters,
  isInSunlight,
  calculateOrbitalVelocity,
  calculateGroundTrack,
  type OrbitalParameters, 
  type SunPosition 
} from './PositionCalculator.js';
export { TelemetryGenerator, type TelemetryState } from './TelemetryGenerator.js';
export { 
  SocketManager, 
  type TelemetryUpdateData, 
  type OrbitalPathsUpdateData, 
  type FrequencyUpdateData, 
  type SimulationStateData 
} from './SocketManager.js';