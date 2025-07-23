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

// TLE Management Types
export interface TLEItem {
  id: string;
  name: string;
  tle: string;
  color: string;
  noradId?: number;
  epoch: number;
  isActive: boolean;
  isDefault: boolean; // Whether this is a built-in TLE vs user-added
  lastUpdated: number;
  source: 'celestrak' | 'manual' | 'default';
  category?: string; // e.g., 'stations', 'weather', 'starlink', etc.
  description?: string;
}

export interface TLEManagementState {
  items: TLEItem[];
  activeItems: string[]; // IDs of currently active TLE items
  lastSync: number;
  version: number;
}

export interface CelestrakTLE {
  OBJECT_NAME: string;
  OBJECT_ID: string;
  EPOCH: string;
  MEAN_MOTION: number;
  ECCENTRICITY: number;
  INCLINATION: number;
  RA_OF_ASC_NODE: number;
  ARG_OF_PERICENTER: number;
  MEAN_ANOMALY: number;
  EPHEMERIS_TYPE: number;
  CLASSIFICATION_TYPE: string;
  NORAD_CAT_ID: number;
  ELEMENT_SET_NO: number;
  REV_AT_EPOCH: number;
  BSTAR: number;
  MEAN_MOTION_DOT: number;
  MEAN_MOTION_DDOT: number;
  TLE_LINE1: string;
  TLE_LINE2: string;
}

export interface CelestrakCategory {
  name: string;
  group: string;
  description: string;
  count: number;
}

export interface TLECreateRequest {
  name: string;
  tle: string;
  color?: string;
  noradId?: number;
  category?: string;
  description?: string;
  source: 'celestrak' | 'manual';
}

export interface TLEUpdateRequest {
  id: string;
  name?: string;
  tle?: string;
  color?: string;
  category?: string;
  description?: string;
  isActive?: boolean;
}

export interface TLEImportRequest {
  source: 'celestrak';
  category: string;
  noradIds?: number[];
  replaceExisting?: boolean;
}

export interface TLEValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  parsed?: {
    satelliteName: string;
    noradId: number;
    epoch: number;
    inclination: number;
    eccentricity: number;
    meanMotion: number;
  };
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
  // TLE Management Events
  tleManagementUpdate: (data: { items: TLEItem[]; activeItems: string[] }) => void;
  tleValidationResult: (data: TLEValidationResult) => void;
  celestrakCategoriesUpdate: (data: { categories: CelestrakCategory[] }) => void;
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
  // TLE Management Events
  createTLE: (data: TLECreateRequest) => void;
  updateTLE: (data: TLEUpdateRequest) => void;
  deleteTLE: (id: string) => void;
  toggleTLEActive: (id: string, isActive: boolean) => void;
  validateTLE: (tle: string) => void;
  importTLEs: (data: TLEImportRequest) => void;
  getCelestrakCategories: () => void;
  syncActiveTLEs: (activeItems: string[]) => void;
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

// Enhanced Satellite Catalog Types
export interface SatCatEntry {
  intlDes: string;           // International Designator (e.g., "1957-001A")
  noradId: number;           // NORAD Catalog Number
  status: string;            // Operational status (* = operational, D = decayed, etc.)
  name: string;              // Satellite name
  country: string;           // Country/organization code
  launchDate: string;        // Launch date (YYYY-MM-DD)
  site: string;              // Launch site code
  decayDate?: string;        // Decay date if applicable
  period: number;            // Orbital period in minutes
  inclination: number;       // Inclination in degrees
  apogee: number;            // Apogee altitude in km
  perigee: number;           // Perigee altitude in km
  radarCrossSection?: number; // Radar cross section in m²
}

export interface EnhancedTLEItem extends TLEItem {
  // Additional metadata from satellite catalog
  intlDes?: string;
  launchDate?: string;
  country?: string;
  launchSite?: string;
  decayDate?: string;
  period?: number;
  inclination?: number;
  apogee?: number;
  perigee?: number;
  radarCrossSection?: number;
  status?: string;
}

export interface SatelliteDatabase {
  satellites: Map<number, EnhancedTLEItem>; // Keyed by NORAD ID
  lastUpdated: number;
  totalCount: number;
  activeCount: number;
} 