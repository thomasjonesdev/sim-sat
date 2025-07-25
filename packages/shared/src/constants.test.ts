import { describe, it, expect } from 'vitest';
import { 
  TLE_DATA, 
  DEFAULT_CONFIG, 
  EARTH_RADIUS_KM, 
  SOCKET_EVENTS, 
  FAILURE_TYPES, 
  STATUS_COLORS, 
  PANEL_COLORS 
} from './constants.js';

describe('constants', () => {
  describe('TLE_DATA', () => {
    it('should contain all expected satellites', () => {
      const expectedSatellites = ['ISS (ZARYA)', 'NOAA-18', 'STARLINK-1007', 'COSMOS-2543'];
      const actualSatellites = Object.keys(TLE_DATA);
      
      expect(actualSatellites).toEqual(expectedSatellites);
    });

    it('should have valid TLE format for each satellite', () => {
      Object.entries(TLE_DATA).forEach(([name, data]) => {
        expect(data.tle).toMatch(/^.+\n1 \d{5}[A-Z] .+\n2 \d{5} .+$/);
        expect(data.color).toMatch(/^#[0-9a-f]{6}$/i);
      });
    });

    it('should have unique colors for each satellite', () => {
      const colors = Object.values(TLE_DATA).map(data => data.color);
      const uniqueColors = [...new Set(colors)];
      
      expect(colors).toHaveLength(uniqueColors.length);
    });
  });

  describe('DEFAULT_CONFIG', () => {
    it('should have expected structure and values', () => {
      expect(DEFAULT_CONFIG).toEqual({
        timeScale: 1.0,
        updateRate: 20,
        isRunning: true,
        selectedSatellite: 'COSMOS-2543',
        showPaths: true,
        isFollowing: false,
        orbitalPathOrbits: 1,
        orbitalPathResolution: 2
      });
    });

    it('should have valid types for all properties', () => {
      expect(typeof DEFAULT_CONFIG.timeScale).toBe('number');
      expect(typeof DEFAULT_CONFIG.updateRate).toBe('number');
      expect(typeof DEFAULT_CONFIG.isRunning).toBe('boolean');
      expect(typeof DEFAULT_CONFIG.selectedSatellite).toBe('string');
      expect(typeof DEFAULT_CONFIG.showPaths).toBe('boolean');
      expect(typeof DEFAULT_CONFIG.isFollowing).toBe('boolean');
      expect(typeof DEFAULT_CONFIG.orbitalPathOrbits).toBe('number');
      expect(typeof DEFAULT_CONFIG.orbitalPathResolution).toBe('number');
    });

    it('should have selectedSatellite that exists in TLE_DATA', () => {
      expect(TLE_DATA).toHaveProperty(DEFAULT_CONFIG.selectedSatellite);
    });
  });

  describe('EARTH_RADIUS_KM', () => {
    it('should be the correct Earth radius in kilometers', () => {
      expect(EARTH_RADIUS_KM).toBe(6371);
      expect(typeof EARTH_RADIUS_KM).toBe('number');
    });
  });

  describe('SOCKET_EVENTS', () => {
    it('should contain all expected socket event names', () => {
      const expectedEvents = {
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
      };

      expect(SOCKET_EVENTS).toEqual(expectedEvents);
    });

    it('should have all values as strings', () => {
      Object.values(SOCKET_EVENTS).forEach(event => {
        expect(typeof event).toBe('string');
      });
    });
  });

  describe('FAILURE_TYPES', () => {
    it('should contain expected failure types', () => {
      expect(FAILURE_TYPES).toEqual(['power', 'thermal', 'comm']);
    });

    it('should be readonly array', () => {
      expect(Array.isArray(FAILURE_TYPES)).toBe(true);
    });
  });

  describe('STATUS_COLORS', () => {
    it('should have expected status colors', () => {
      expect(STATUS_COLORS).toEqual({
        ACTIVE: '#2ed573',
        INACTIVE: '#747d8c',
        CRITICAL: '#ff4757'
      });
    });

    it('should have valid hex color format', () => {
      Object.values(STATUS_COLORS).forEach(color => {
        expect(color).toMatch(/^#[0-9a-f]{6}$/i);
      });
    });
  });

  describe('PANEL_COLORS', () => {
    it('should have expected panel colors', () => {
      expect(PANEL_COLORS).toEqual({
        TELEMETRY: '#00ff88',
        CONTROLS: '#0097e6',
        SATELLITES: '#ff6b6b',
        FREQUENCY: '#f39c12'
      });
    });

    it('should have valid hex color format', () => {
      Object.values(PANEL_COLORS).forEach(color => {
        expect(color).toMatch(/^#[0-9a-f]{6}$/i);
      });
    });

    it('should have unique colors', () => {
      const colors = Object.values(PANEL_COLORS);
      const uniqueColors = [...new Set(colors)];
      
      expect(colors).toHaveLength(uniqueColors.length);
    });
  });
}); 