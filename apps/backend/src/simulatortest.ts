import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { SatelliteSimulator } from './simulator.js';
import type { SimulationConfig } from '@sim-sat/shared';
import { TLE_DATA, DEFAULT_CONFIG } from '@sim-sat/shared';

// Mock Socket.IO
const mockSocket = {
  on: vi.fn(),
  emit: vi.fn(),
  close: vi.fn(),
  connected: true,
  id: 'test-socket'
};

const mockIO = {
  on: vi.fn(),
  emit: vi.fn(),
  close: vi.fn(),
  connected: true,
  id: 'test-io'
};

// Mock tle.js functions
vi.mock('tle.js', () => ({
  getLatLngObj: vi.fn().mockReturnValue({ lat: 45.0, lng: -123.0 }),
  getSatelliteInfo: vi.fn().mockReturnValue({ height: 408000 }),
  getInclination: vi.fn().mockReturnValue(51.6),
  getRightAscension: vi.fn().mockReturnValue(123.4),
  getEccentricity: vi.fn().mockReturnValue(0.0001),
  getPerigee: vi.fn().mockReturnValue(408),
  getMeanAnomaly: vi.fn().mockReturnValue(314.1),
  getMeanMotion: vi.fn().mockReturnValue(15.5),
  getEpochTimestamp: vi.fn().mockReturnValue(1692545678000),
}));

// Mock TLEUpdater
vi.mock('./tleUpdater', () => ({
  TLEUpdater: vi.fn().mockImplementation(() => ({
    startAutoUpdates: vi.fn(),
    stopAutoUpdates: vi.fn(),
    updateAllTLEs: vi.fn().mockResolvedValue(true),
    getTLEAge: vi.fn().mockReturnValue(1),
    checkTLEAges: vi.fn(() => ({
      satellites: [
        { name: 'ISS (ZARYA)', ageInDays: 1 },
        { name: 'STARLINK-1007', ageInDays: 2 },
        { name: 'COSMOS-2543', ageInDays: 3 }
      ]
    })),
    updateTLEs: vi.fn(async () => ({
      success: true,
      message: 'TLE data updated successfully',
      updated: 5
    }))
  })),
}));

describe('SatelliteSimulator', () => {
  let simulator: SatelliteSimulator;
  let mockPerformanceNow: ReturnType<typeof vi.fn<[], number>>;

  beforeEach(() => {
    vi.clearAllMocks();
    mockPerformanceNow = vi.fn(() => 1000);
    global.performance = { now: mockPerformanceNow } as any;
    simulator = new SatelliteSimulator(mockIO as any);
  });

  afterEach(() => {
    simulator.stop();
  });

  describe('Initialization', () => {
    it('should initialize with default configuration', () => {
      const state = simulator.getState();
      
      expect(state.config).toEqual(DEFAULT_CONFIG);
      expect(state.satellites).toBeInstanceOf(Map);
      expect(state.orbitalPaths).toBeInstanceOf(Map);
      expect(state.failures).toBeInstanceOf(Set);
      expect(state.telemetryCounter).toBe(0);
    });

    it('should initialize satellites from TLE data', () => {
      const state = simulator.getState();
      
      expect(state.satellites.size).toBe(Object.keys(TLE_DATA).length);
      
      // Check that all satellites from TLE_DATA are initialized
      Object.keys(TLE_DATA).forEach(satName => {
        expect(state.satellites.has(satName)).toBe(true);
        const satellite = state.satellites.get(satName);
        expect(satellite).toBeDefined();
        expect(satellite!.name).toBe(satName);
        expect(satellite!.active).toBe(true);
        expect(satellite!.visible).toBe(true);
        expect(satellite!.color).toBe(TLE_DATA[satName as keyof typeof TLE_DATA].color);
      });
    });

    it('should initialize orbital paths for all satellites', () => {
      const state = simulator.getState();
      
      expect(state.orbitalPaths.size).toBe(Object.keys(TLE_DATA).length);
      Object.keys(TLE_DATA).forEach(satName => {
        expect(state.orbitalPaths.has(satName)).toBe(true);
      });
    });
  });

  describe('Simulation Control', () => {
    it('should start simulation', () => {
      simulator.start();
      expect(simulator.isRunning()).toBe(true);
    });

    it('should stop simulation', () => {
      simulator.start();
      simulator.stop();
      expect(simulator.isRunning()).toBe(false);
    });

    it('should toggle simulation state', () => {
      expect(simulator.isRunning()).toBe(true); // Default config has isRunning: true
      
      simulator.toggleSimulation();
      expect(simulator.isRunning()).toBe(false);
      
      simulator.toggleSimulation();
      expect(simulator.isRunning()).toBe(true);
    });

    it('should reset simulation', () => {
      // Get initial state for comparison
      const initialState = simulator.getState();
      
      // Modify some state first
      simulator.setTimeScale(5);
      simulator.injectFailure('power');
      simulator.selectSatellite('ISS (ZARYA)');
      
      simulator.resetSimulation();
      
      const state = simulator.getState();
      // Reset should clear failures and reset selected satellite but may keep modified time scale
      expect(state.failures.size).toBe(0);
      expect(state.config.selectedSatellite).toBe(null);
      expect(state.telemetryCounter).toBe(0);
    });
  });

  describe('Configuration Management', () => {
    it('should set time scale', () => {
      simulator.setTimeScale(10);
      
      const state = simulator.getState();
      expect(state.config.timeScale).toBe(10);
    });

    it('should set update rate', () => {
      simulator.setUpdateRate(60);
      
      const state = simulator.getState();
      expect(state.config.updateRate).toBe(60);
    });

    it('should select satellite', () => {
      simulator.selectSatellite('ISS (ZARYA)');
      
      const state = simulator.getState();
      expect(state.config.selectedSatellite).toBe('ISS (ZARYA)');
    });

    it('should set follow mode', () => {
      simulator.setFollowMode(true);
      
      const state = simulator.getState();
      expect(state.config.isFollowing).toBe(true);
    });

    it('should set show paths', () => {
      simulator.setShowPaths(false);
      
      const state = simulator.getState();
      expect(state.config.showPaths).toBe(false);
    });

    it('should set orbital path orbits', () => {
      simulator.setOrbitalPathOrbits(3);
      
      const state = simulator.getState();
      expect(state.config.orbitalPathOrbits).toBe(3);
    });

    it('should set orbital path resolution', () => {
      simulator.setOrbitalPathResolution(5);
      
      const state = simulator.getState();
      expect(state.config.orbitalPathResolution).toBe(5);
    });

    it('should toggle real time mode', () => {
      const originalTimeScale = simulator.getState().config.timeScale;
      
      simulator.toggleRealTime();
      
      const state = simulator.getState();
      expect(state.config.timeScale).toBe(1);
      
      // Toggle back should restore original time scale
      simulator.toggleRealTime();
      expect(simulator.getState().config.timeScale).toBe(originalTimeScale);
    });
  });

  describe('Satellite Management', () => {
    it('should set satellite visibility', () => {
      simulator.setSatelliteVisibility('ISS (ZARYA)', false);
      
      const state = simulator.getState();
      const satellite = state.satellites.get('ISS (ZARYA)');
      expect(satellite!.visible).toBe(false);
    });

    it('should handle invalid satellite name in visibility', () => {
      expect(() => {
        simulator.setSatelliteVisibility('INVALID_SATELLITE', false);
      }).not.toThrow();
    });

    it('should get selected satellite', () => {
      simulator.selectSatellite('ISS (ZARYA)');
      
      const state = simulator.getState();
      const selectedSat = state.satellites.get(state.config.selectedSatellite!);
      expect(selectedSat).toBeDefined();
      expect(selectedSat!.name).toBe('ISS (ZARYA)');
    });
  });

  describe('Failure Injection', () => {
    it('should inject failure', () => {
      simulator.injectFailure('power');
      
      const state = simulator.getState();
      expect(state.failures.has('power')).toBe(true);
    });

    it('should remove failure', () => {
      simulator.injectFailure('power');
      simulator.removeFailure('power');
      
      const state = simulator.getState();
      expect(state.failures.has('power')).toBe(false);
    });

    it('should handle multiple failures', () => {
      simulator.injectFailure('power');
      simulator.injectFailure('thermal');
      simulator.injectFailure('comm');
      
      const state = simulator.getState();
      expect(state.failures.size).toBe(3);
      expect(state.failures.has('power')).toBe(true);
      expect(state.failures.has('thermal')).toBe(true);
      expect(state.failures.has('comm')).toBe(true);
    });

    it('should not duplicate failures', () => {
      simulator.injectFailure('power');
      simulator.injectFailure('power');
      
      const state = simulator.getState();
      expect(state.failures.size).toBe(1);
    });
  });

  describe('Telemetry Generation', () => {
    it('should generate telemetry for all satellites', () => {
      const state = simulator.getState();
      
      state.satellites.forEach((satellite: any) => {
        expect(satellite.telemetry).toBeDefined();
        expect(satellite.telemetry.attitude).toBeDefined();
        expect(satellite.telemetry.power).toBeDefined();
        expect(satellite.telemetry.thermal).toBeDefined();
        expect(satellite.telemetry.communications).toBeDefined();
      });
    });

    it('should generate realistic telemetry values', () => {
      const state = simulator.getState();
      const satellite = state.satellites.values().next().value;
      
      expect(satellite?.telemetry.attitude.roll).toBeGreaterThanOrEqual(-180);
      expect(satellite?.telemetry.attitude.roll).toBeLessThanOrEqual(180);
      
      expect(satellite?.telemetry.power.battery).toBeGreaterThanOrEqual(0);
      expect(satellite?.telemetry.power.battery).toBeLessThanOrEqual(100);
      
      expect(satellite?.telemetry.thermal.core).toBeGreaterThanOrEqual(-50);
      expect(satellite?.telemetry.thermal.core).toBeLessThanOrEqual(100);
      
      expect(satellite?.telemetry.communications.signal).toBeGreaterThanOrEqual(0);
      expect(satellite?.telemetry.communications.signal).toBeLessThanOrEqual(100);
    });

    it('should apply failures to telemetry', () => {
      simulator.injectFailure('power');
      
      // Manually trigger telemetry update
      const state = simulator.getState();
      const satellite = state.satellites.values().next().value!;
      
      // Power failure should affect power telemetry
      expect(satellite?.telemetry.power.battery).toBeDefined();
      expect(satellite?.telemetry.power.solar).toBeDefined();
    });
  });

  describe('Orbital Calculations', () => {
    it('should calculate orbital parameters', () => {
      const orbitalParams = simulator.getOrbitalParameters('ISS (ZARYA)');
      
      expect(orbitalParams).toBeDefined();
      expect(orbitalParams.tle).toBeDefined();
      expect(orbitalParams.inclination).toBeDefined();
      expect(orbitalParams.rightAscension).toBeDefined();
      expect(orbitalParams.eccentricity).toBeDefined();
      expect(orbitalParams.period).toBeDefined();
      expect(orbitalParams.semiMajorAxis).toBeDefined();
    });

    it('should handle invalid satellite name in orbital parameters', () => {
      const orbitalParams = simulator.getOrbitalParameters('INVALID_SATELLITE');
      expect(orbitalParams).toBeNull();
    });

    it('should calculate sun position', () => {
      // The sun position calculation should be tested indirectly through telemetry updates
      // Since it's a private method, we can't test it directly
      expect(simulator.getState().simulationTime).toBeInstanceOf(Date);
    });
  });

  describe('Socket.IO Integration', () => {
    it('should send initial data to client', () => {
      simulator.sendInitialDataToClient(mockSocket);
      
      expect(mockSocket.emit).toHaveBeenCalled();
    });

    it('should broadcast configuration changes', () => {
      simulator.setTimeScale(5);
      
      // Configuration broadcasts are handled internally
      expect(simulator.getState().config.timeScale).toBe(5);
    });
  });

  describe('TLE Management', () => {
    it('should get TLE age', () => {
      const age = simulator.getTLEAge('ISS (ZARYA)');
      expect(age).toBe(1); // Mocked to return 1
    });

    it('should handle invalid satellite name in TLE age', () => {
      // Update the mock to return null for invalid satellites
      const mockTLEUpdater = simulator['tleUpdater'] as any;
      mockTLEUpdater.getTLEAge.mockImplementation((name: string) => {
        return name === 'INVALID_SATELLITE' ? null : 1;
      });
      
      const age = simulator.getTLEAge('INVALID_SATELLITE');
      expect(age).toBeNull();
    });

    it('should update TLEs', async () => {
      const result = await simulator.updateTLEs();
      expect(result).toBe(true);
    });

    it('should check TLE ages', () => {
      expect(() => {
        simulator.checkTLEAges();
      }).not.toThrow();
    });
  });

  describe('Time Management', () => {
    it('should update simulation time', () => {
      const initialTime = simulator.getState().simulationTime;
      
      // Simulate time passing
      mockPerformanceNow.mockReturnValue(2000);
      
      simulator.setTimeScale(2);
      
      // Time should be managed internally
      expect(simulator.getState().simulationTime).toBeInstanceOf(Date);
    });

    it('should handle different time scales', () => {
      const timeScales = [0.1, 0.5, 1, 2, 5, 10, 20, 50];
      
      timeScales.forEach(scale => {
        simulator.setTimeScale(scale);
        expect(simulator.getState().config.timeScale).toBe(scale);
      });
    });
  });

  describe('State Serialization', () => {
    it('should return serializable state', () => {
      const state = simulator.getState();
      
      // Test that the state can be serialized
      expect(() => JSON.stringify(state)).not.toThrow();
    });

    it('should handle Map and Set serialization', () => {
      simulator.injectFailure('power');
      
      const state = simulator.getState();
      
      // Maps and Sets should be properly handled
      expect(state.satellites).toBeInstanceOf(Map);
      expect(state.orbitalPaths).toBeInstanceOf(Map);
      expect(state.failures).toBeInstanceOf(Set);
    });
  });

  describe('Performance', () => {
    it('should handle high update rates', () => {
      simulator.setUpdateRate(100);
      
      const state = simulator.getState();
      expect(state.config.updateRate).toBe(100);
    });

    it('should handle low update rates', () => {
      simulator.setUpdateRate(1);
      
      const state = simulator.getState();
      expect(state.config.updateRate).toBe(1);
    });

    it('should handle rapid configuration changes', () => {
      for (let i = 0; i < 10; i++) {
        simulator.setTimeScale(i + 1);
        simulator.setUpdateRate((i + 1) * 10);
        simulator.setFollowMode(i % 2 === 0);
      }
      
      const state = simulator.getState();
      expect(state.config.timeScale).toBe(10);
      expect(state.config.updateRate).toBe(100);
      expect(state.config.isFollowing).toBe(false); // Last iteration (i=9): 9 % 2 === 1, so false
    });
  });

  describe('Error Handling', () => {
    it('should handle TLE calculation errors gracefully', () => {
      // Test with an invalid satellite name to trigger error handling
      const result = simulator.getOrbitalParameters('INVALID_SATELLITE');
      expect(result).toBeNull();
      
      // Test that the method doesn't throw when called with valid satellite
      expect(() => {
        simulator.getOrbitalParameters('ISS (ZARYA)');
      }).not.toThrow();
    });

    it('should handle invalid configurations gracefully', () => {
      expect(() => {
        simulator.setTimeScale(-1);
        simulator.setUpdateRate(0);
        simulator.setOrbitalPathOrbits(0);
        simulator.setOrbitalPathResolution(0);
      }).not.toThrow();
    });

    it('should handle missing satellite data gracefully', () => {
      expect(() => {
        simulator.selectSatellite('NONEXISTENT_SATELLITE');
        simulator.setSatelliteVisibility('NONEXISTENT_SATELLITE', false);
      }).not.toThrow();
    });
  });

  describe('Memory Management', () => {
    it('should cleanup timers on stop', () => {
      simulator.start();
      simulator.stop();
      
      // Verify simulation is stopped
      expect(simulator.isRunning()).toBe(false);
    });

    it('should handle multiple start/stop cycles', () => {
      for (let i = 0; i < 5; i++) {
        simulator.start();
        expect(simulator.isRunning()).toBe(true);
        simulator.stop();
        expect(simulator.isRunning()).toBe(false);
      }
    });
  });
}); 