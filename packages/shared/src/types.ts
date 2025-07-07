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

export interface OrbitalParameters {
  // TLE Data
  tle: string;
  epoch: number;
  
  // Keplerian Elements
  inclination: number; // degrees
  rightAscension: number; // degrees
  eccentricity: number; // dimensionless
  argumentOfPerigee: number; // degrees
  meanAnomaly: number; // degrees
  meanMotion: number; // revolutions per day
  
  // Computed Parameters
  semiMajorAxis: number; // km
  period: number; // minutes
  apogee: number; // km (apostasis for Earth orbit)
  perigee: number; // km (peristasis for Earth orbit)
  
  // Current Anomaly Angles
  trueAnomaly: number; // degrees
  eccentricAnomaly: number; // degrees
  meanAnomalyCurrent: number; // degrees (updated from current time)
}

export interface SatelliteData {
  name: string;
  satrec: any; // satellite.js satrec object
  color: string;
  position: SatellitePosition;
  velocity: Velocity;
  telemetry: SatelliteTelemetry;
  orbitalParameters?: OrbitalParameters;
  active: boolean;
  visible: boolean;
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
  orbitalPathOrbits: number; // Number of orbits to show in path (1, 2, or 3)
  orbitalPathResolution: number; // Minutes per path point (affects smoothness)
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
    satellites: Array<{ name: string; position: SatellitePosition; velocity: Velocity; telemetry: SatelliteTelemetry; orbitalParameters?: OrbitalParameters; active: boolean; visible: boolean; color: string }>;
    simulationTime: Date;
    sunPosition: SunPosition;
  }) => void;
  orbitalPathsUpdate: (data: {
    orbitalPaths: Array<OrbitalPath>;
  }) => void;
  simulationState: (state: BroadcastState) => void;
  frequencyUpdate: (data: { actualFreq: number; dataPoints: number; simTime: string }) => void;
  tleUpdateStatus: (data: { success: boolean; message: string; updated?: string[] }) => void;
  tleAgeStatus: (data: { satellites: Array<{ name: string; age: number; status: 'fresh' | 'warning' | 'old' }> }) => void;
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
  setOrbitalPathOrbits: (orbits: number) => void;
  setOrbitalPathResolution: (resolution: number) => void;
  toggleSatelliteVisibility: (name: string, visible: boolean) => void;
  updateTLEs: () => void;
  checkTLEAges: () => void;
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