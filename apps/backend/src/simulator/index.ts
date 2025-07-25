export { SatelliteSimulator } from './SatelliteSimulator.js';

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