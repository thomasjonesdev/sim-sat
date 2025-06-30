export interface SatellitePosition {
  lat: number;
  lng: number;
  alt: number; // in globe radius units
}

export interface SunPosition {
  lat: number;
  lng: number;
  declination: number;
  rightAscension: number;
}

export interface Velocity {
  x: number;
  y: number;
  z: number;
  magnitude: number;
}

export interface AttitudeTelemetry {
  roll: number;
  pitch: number;
  yaw: number;
  rate: number;
}

export interface PowerTelemetry {
  battery: number; // percentage
  solar: number; // watts
  voltage: number; // volts
  draw: number; // watts
}

export interface ThermalTelemetry {
  core: number; // celsius
  solar: number; // celsius
  battery: number; // celsius
}

export interface CommunicationsTelemetry {
  signal: number; // percentage
  dataRate: number; // bits per second
  packetLoss: number; // percentage
}

export interface SatelliteTelemetry {
  attitude: AttitudeTelemetry;
  power: PowerTelemetry;
  thermal: ThermalTelemetry;
  communications: CommunicationsTelemetry;
}

export interface TLEData {
  tle: string;
  color: string;
}

export interface SatelliteData {
  name: string;
  satrec: any; // satellite.js satrec object
  color: string;
  position: SatellitePosition;
  velocity: Velocity;
  telemetry: SatelliteTelemetry;
  active: boolean;
}

export interface OrbitalPath {
  name: string;
  coords: [number, number, number][]; // [lat, lng, alt]
  color: string;
}

export interface SimulationConfig {
  timeScale: number;
  updateRate: number;
  isRunning: boolean;
  selectedSatellite: string | null;
  showPaths: boolean;
  isFollowing: boolean;
}

export interface FailureTypes {
  power: boolean;
  thermal: boolean;
  comm: boolean;
}

export interface SimulationState {
  simulationTime: Date;
  satellites: Map<string, SatelliteData>;
  orbitalPaths: Map<string, [number, number, number][]>; // Updated to 3D
  failures: Set<string>;
  telemetryCounter: number;
  config: SimulationConfig;
}

// Broadcast state interface (serializable version of SimulationState)
export interface BroadcastState {
  simulationTime?: Date;
  config?: SimulationConfig;
  failures?: string[]; // Array instead of Set for serialization
  telemetryCounter?: number;
}

// WebSocket Events
export interface ServerToClientEvents {
  telemetryUpdate: (data: {
    satellites: Array<{ name: string; position: SatellitePosition; velocity: Velocity; telemetry: SatelliteTelemetry; active: boolean; color: string }>;
    simulationTime: Date;
    sunPosition: SunPosition;
  }) => void;
  orbitalPathsUpdate: (data: {
    orbitalPaths: Array<OrbitalPath>;
  }) => void;
  simulationState: (state: BroadcastState) => void;
  frequencyUpdate: (data: { actualFreq: number; dataPoints: number; simTime: string }) => void;
}

export interface ClientToServerEvents {
  setTimeScale: (scale: number) => void;
  setUpdateRate: (rate: number) => void;
  toggleSimulation: () => void;
  resetSimulation: () => void;
  selectSatellite: (name: string) => void;
  toggleRealTime: () => void;
  followSatellite: (follow: boolean) => void;
  toggleOrbitalPath: (show: boolean) => void;
  injectFailure: (type: string) => void;
  removeFailure: (type: string) => void;
}

export interface GlobeControls {
  followSatellite: () => void;
  toggleOrbitalPath: () => void;
  resetView: () => void;
  injectFailure: (type: string) => void;
}

export interface TelemetryDisplayProps {
  satellite: SatelliteData | null;
}

export interface SimulatorControlsProps {
  config: SimulationConfig;
  onConfigChange: (config: Partial<SimulationConfig>) => void;
  onFailureToggle: (type: string) => void;
  failures: Set<string>;
}

export interface SatelliteListProps {
  satellites: Map<string, SatelliteData>;
  selectedSatellite: string | null;
  onSelect: (name: string) => void;
}

export type FailureType = 'power' | 'thermal' | 'comm'; 