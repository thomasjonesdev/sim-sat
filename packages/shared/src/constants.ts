export const TLE_DATA = {
  'ISS (ZARYA)': {
    tle: `ISS (ZARYA)
1 25544U 98067A   25178.70653524  .00007302  00000-0  13451-3 0  9994
2 25544  51.6350 254.9416 0002220 300.1430  59.9339 15.50274787516792`,
    color: '#ff4757'
  },
  'NOAA-18': {
    tle: `NOAA 18
1 28654U 05018A   24180.83416667  .00000456  00000-0  26969-4 0  9992
2 28654  99.0983  71.0515 0013718 149.8084 210.4300 14.12345678900001`,
    color: '#0097e6'
  },
  'STARLINK-1007': {
    tle: `STARLINK-1007
1 44713U 19074A   24180.25000000  .00002182  00000-0  15234-3 0  9997
2 44713  53.0534 245.7568 0001234  94.8340 265.1124 15.08764321000000`,
    color: '#2ed573'
  },
  'COSMOS-2543': {
    tle: `COSMOS 2543
1 44299U 19038A   24180.12345678  .00000009  00000-0  10000-3 0  9996
2 44299  64.8200 123.4567 0123456  78.9012 281.2345 14.19697694123456`,
    color: '#ffa502'
  }
} as const;

export const DEFAULT_CONFIG = {
  timeScale: 1.0,
  updateRate: 20,
  isRunning: true,
  selectedSatellite: 'COSMOS-2543',
  showPaths: true,
  isFollowing: false,
  orbitalPathOrbits: 1, // Show 1 orbit by default
  orbitalPathResolution: 2 // 2 minutes per point for smooth paths
};

export const EARTH_RADIUS_KM = 6371;

export const SOCKET_EVENTS = {
  TELEMETRY_UPDATE: 'telemetryUpdate',
  ORBITAL_PATHS_UPDATE: 'orbitalPathsUpdate',
  SIMULATION_STATE: 'simulationState',
  FREQUENCY_UPDATE: 'frequencyUpdate',
  SET_TIME_SCALE: 'setTimeScale',
  SET_UPDATE_RATE: 'setUpdateRate',
  TOGGLE_SIMULATION: 'toggleSimulation',
  RESET_SIMULATION: 'resetSimulation',
  SELECT_SATELLITE: 'selectSatellite',
  TOGGLE_REAL_TIME: 'toggleRealTime',
  FOLLOW_SATELLITE: 'followSatellite',
  TOGGLE_ORBITAL_PATH: 'toggleOrbitalPath',
  SET_ORBITAL_PATH_ORBITS: 'setOrbitalPathOrbits',
  SET_ORBITAL_PATH_RESOLUTION: 'setOrbitalPathResolution',
  INJECT_FAILURE: 'injectFailure',
  REMOVE_FAILURE: 'removeFailure'
} as const;

export const FAILURE_TYPES = ['power', 'thermal', 'comm'] as const;

export const STATUS_COLORS = {
  ACTIVE: '#2ed573',
  INACTIVE: '#747d8c', 
  CRITICAL: '#ff4757'
} as const;

export const PANEL_COLORS = {
  TELEMETRY: '#00ff88',
  CONTROLS: '#0097e6',
  SATELLITES: '#ff6b6b',
  FREQUENCY: '#f39c12'
} as const; 