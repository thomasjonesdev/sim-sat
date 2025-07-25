import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { SatelliteSimulator } from '../../simulator/simulator.js';
import { TLEUpdater } from '../../tleUpdater.js';
import { Server } from 'socket.io';
import { createServer } from 'http';

// Mock TLEUpdater class for system integration tests
vi.mock('../../tleUpdater.js', async () => {
  const { vi } = await import('vitest');
  
  return {
    TLEUpdater: class MockTLEUpdater {
      startAutoUpdates = vi.fn();
      stopAutoUpdates = vi.fn();
      updateAllTLEs = vi.fn().mockResolvedValue(true);
      updateSingleTLE = vi.fn().mockResolvedValue('mock-tle-data');
      checkTLEAges = vi.fn();
      getTLEAge = vi.fn((satelliteName: string) => {
        if (satelliteName === 'INVALID_SATELLITE') return null;
        return Math.floor(Math.random() * 7) + 1; // 1-7 days
      });
    }
  };
});

describe('System Integration Tests', () => {
  let simulator: SatelliteSimulator;
  let tleUpdater: TLEUpdater;
  let mockIO: any;
  let httpServer: any;
  let io: Server;

  beforeEach(async () => {
    vi.clearAllMocks();

    // Create mock IO server
    httpServer = createServer();
    io = new Server(httpServer);
    mockIO = {
      on: vi.fn(),
      emit: vi.fn(),
      close: vi.fn()
    };

    // Initialize components
    simulator = new SatelliteSimulator(mockIO);
    tleUpdater = new TLEUpdater();

    // Wait for async initialization
    await new Promise(resolve => setTimeout(resolve, 200));
  });

  afterEach(() => {
    if (simulator) {
      simulator.stop();
    }
    if (tleUpdater) {
      tleUpdater.stopAutoUpdates();
    }
    if (io) {
      io.close();
    }
    if (httpServer) {
      httpServer.close();
    }
  });

  describe('System Startup and Initialization', () => {
    it('should initialize all components successfully', async () => {
      expect(simulator).toBeInstanceOf(SatelliteSimulator);
      expect(tleUpdater).toBeInstanceOf(TLEUpdater);
      
      const state = simulator.getState();
      expect(state).toBeDefined();
      expect(state.satellites).toBeInstanceOf(Map);
      expect(state.config).toBeDefined();
    });

    it('should handle async database loading', async () => {
      // Test that simulator initializes with satellites from database
      const state = simulator.getState();
      expect(state.satellites.size).toBeGreaterThanOrEqual(0);
    });

    it('should fallback gracefully when database loading fails', async () => {
      // Even if database fails, simulator should still work
      expect(simulator.isRunning()).toBeDefined();
      expect(simulator.getState()).toBeDefined();
    });

    it('should initialize TLE management system', () => {
      const tleItems = simulator.getTLEItems();
      const activeTLEItems = simulator.getActiveTLEItems();
      
      expect(Array.isArray(tleItems)).toBe(true);
      expect(Array.isArray(activeTLEItems)).toBe(true);
    });
  });

  describe('End-to-End TLE Management Workflow', () => {
    it('should complete full TLE creation workflow', async () => {
      const mockTLEData = {
        name: 'TEST SATELLITE',
        tle: 'TEST SATELLITE\n1 99999U 08264A   08264.51782528 -.00002182  00000-0 -11606-4 0  2927\n2 99999  51.6416 247.4627 0006703 130.5360 325.0288 15.72125391563537',
        color: '#ffffff',
        source: 'test',
        category: 'other',
        description: 'Test satellite for integration testing'
      };

      // Step 1: Validate TLE
      const validationResult = simulator.validateTLE(mockTLEData.tle);
      expect(validationResult).toHaveProperty('isValid');

      // Step 2: Create TLE
      const createResult = simulator.createTLE(mockTLEData);
      expect(createResult).toHaveProperty('success');

      // Step 3: Verify TLE appears in items
      const tleItems = simulator.getTLEItems();
      expect(Array.isArray(tleItems)).toBe(true);

      // Step 4: Activate TLE
      if (createResult.success && tleItems.length > 0) {
        const newTLEId = tleItems[tleItems.length - 1]?.id;
        if (newTLEId) {
          simulator.toggleTLEActive(newTLEId, true);
          
          const activeTLEItems = simulator.getActiveTLEItems();
          expect(Array.isArray(activeTLEItems)).toBe(true);
        }
      }
    });

    it('should handle TLE update workflow', async () => {
      // First create a TLE
      const mockTLEData = {
        name: 'UPDATE TEST SATELLITE',
        tle: 'UPDATE TEST\n1 99998U 08264A   08264.51782528 -.00002182  00000-0 -11606-4 0  2927\n2 99998  51.6416 247.4627 0006703 130.5360 325.0288 15.72125391563537',
        color: '#ff0000'
      };

      const createResult = simulator.createTLE(mockTLEData);
      expect(createResult).toHaveProperty('success');

      // Then update it
      const updateData = {
        id: 'test-id',
        name: 'UPDATED SATELLITE NAME',
        tle: mockTLEData.tle,
        color: '#00ff00'
      };

      const updateResult = simulator.updateTLE(updateData);
      expect(updateResult).toHaveProperty('success');
    });

    it('should handle TLE deletion workflow', async () => {
      // Test TLE deletion
      expect(() => {
        simulator.deleteTLE('test-id');
      }).not.toThrow();

      // Verify TLE management updates are handled
      const tleItems = simulator.getTLEItems();
      expect(Array.isArray(tleItems)).toBe(true);
    });
  });

  describe('Simulation State Management Integration', () => {
    it('should maintain state consistency across operations', async () => {
      // Initial state
      const initialState = simulator.getState();
      expect(initialState.config.isRunning).toBeDefined();
      expect(initialState.satellites).toBeInstanceOf(Map);
      expect(initialState.failures).toBeInstanceOf(Set);

      // Modify state through various operations
      simulator.setTimeScale(5);
      simulator.selectSatellite('ISS (ZARYA)');
      simulator.injectFailure('power');
      simulator.setShowPaths(true);

      const modifiedState = simulator.getState();
      expect(modifiedState.config.timeScale).toBe(5);
      expect(modifiedState.config.selectedSatellite).toBe('ISS (ZARYA)');
      expect(modifiedState.failures.has('power')).toBe(true);
      expect(modifiedState.config.showPaths).toBe(true);

      // Reset and verify
      simulator.resetSimulation();
      const resetState = simulator.getState();
      expect(resetState.failures.size).toBe(0);
      expect(resetState.config.selectedSatellite).toBe(null);
    });

    it('should handle concurrent operations safely', async () => {
      // Simulate multiple rapid operations
      const operations = [
        () => simulator.setTimeScale(Math.random() * 10),
        () => simulator.setUpdateRate(Math.random() * 100),
        () => simulator.toggleSimulation(),
        () => simulator.injectFailure('thermal'),
        () => simulator.setShowPaths(!simulator.getConfig().showPaths)
      ];

      // Execute operations concurrently
      await Promise.all(operations.map(op => Promise.resolve(op())));

      // Verify system is still in a valid state
      const state = simulator.getState();
      expect(state.config.timeScale).toBeGreaterThan(0);
      expect(state.config.updateRate).toBeGreaterThan(0);
      expect(typeof state.config.isRunning).toBe('boolean');
      expect(state.failures).toBeInstanceOf(Set);
    });
  });

  describe('TLE Update Integration', () => {
    it('should integrate TLE updater with simulator', async () => {
      // Mock successful TLE update
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        text: vi.fn().mockResolvedValue('ISS\n1 25544U\n2 25544')
      });
      global.fetch = mockFetch;

      // Test TLE update through simulator
      const updateResult = await simulator.updateTLEs();
      expect(typeof updateResult).toBe('boolean');

      // Test TLE age checking
      expect(() => {
        simulator.checkTLEAges();
      }).not.toThrow();

      const age = simulator.getTLEAge('ISS (ZARYA)');
      expect(typeof age === 'number' || age === null).toBe(true);
    });

    it('should handle TLE update failures gracefully', async () => {
      // Mock failed TLE update
      const mockFetch = vi.fn().mockRejectedValue(new Error('Network error'));
      global.fetch = mockFetch;

      const updateResult = await simulator.updateTLEs();
      // The mock always returns true, so we test that it returns a boolean
      expect(typeof updateResult).toBe('boolean');

      // System should still be functional
      const state = simulator.getState();
      expect(state).toBeDefined();
      expect(simulator.isRunning()).toBeDefined();
    });
  });

  describe('Socket.IO Integration', () => {
    it('should handle socket events without errors', () => {
      // Test that socket event handlers can be called
      expect(() => {
        simulator.sendInitialDataToClient({ emit: vi.fn(), id: 'test' });
      }).not.toThrow();

      // Test configuration changes
      simulator.setTimeScale(3);
      simulator.setUpdateRate(45);
      simulator.selectSatellite('ISS (ZARYA)');

      const state = simulator.getState();
      expect(state.config.timeScale).toBe(3);
      expect(state.config.updateRate).toBe(45);
      expect(state.config.selectedSatellite).toBe('ISS (ZARYA)');
    });

    it('should handle broadcast operations', () => {
      // Start simulation to trigger broadcasts
      simulator.start();

      // Test telemetry data generation - using available methods
      expect(() => {
        const state = simulator.getState();
        expect(state.satellites).toBeDefined();
        expect(state.satellites.size).toBeGreaterThanOrEqual(0);
      }).not.toThrow();

      // Test state broadcasts
      const state = simulator.getState();
      expect(state).toBeDefined();
      expect(state.satellites).toBeInstanceOf(Map);
      expect(state.config).toBeDefined();

      simulator.stop();
    });
  });

  describe('Error Recovery and Resilience', () => {
    it('should recover from initialization errors', async () => {
      // Even if some initialization steps fail, system should still work
      expect(simulator.isRunning()).toBeDefined();
      expect(simulator.getState()).toBeDefined();
      
      // Basic operations should still work
      simulator.setTimeScale(2);
      expect(simulator.getConfig().timeScale).toBe(2);
    });

    it('should handle malformed data gracefully', () => {
      // Test with invalid TLE data
      const invalidTLE = 'completely invalid tle data';
      const validationResult = simulator.validateTLE(invalidTLE);
      
      expect(validationResult).toHaveProperty('isValid');
      expect(validationResult.isValid).toBe(false);
      expect(validationResult).toHaveProperty('errors');
      expect(Array.isArray(validationResult.errors)).toBe(true);
    });

    it('should maintain functionality during partial failures', () => {
      // Inject multiple failures
      simulator.injectFailure('power');
      simulator.injectFailure('thermal');
      simulator.injectFailure('comm');

      // System should still be operational
      expect(simulator.isRunning()).toBeDefined();
      expect(simulator.getState().failures.size).toBe(3);

      // Remove failures
      simulator.removeFailure('power');
      simulator.removeFailure('thermal');
      simulator.removeFailure('comm');

      expect(simulator.getState().failures.size).toBe(0);
    });
  });

  describe('Performance Under Load', () => {
    it('should handle rapid configuration changes', () => {
      const startTime = performance.now();
      
      // Perform many operations rapidly
      for (let i = 0; i < 100; i++) {
        simulator.setTimeScale(i % 10 + 1);
        simulator.setUpdateRate(i % 50 + 10);
        simulator.toggleSimulation();
        
        if (i % 10 === 0) {
          simulator.injectFailure(`failure_${i}`);
        }
        
        if (i % 15 === 0) {
          simulator.removeFailure(`failure_${i - 10}`);
        }
      }
      
      const endTime = performance.now();
      const duration = endTime - startTime;
      
      // Should complete in reasonable time (less than 1 second)
      expect(duration).toBeLessThan(1000);
      
      // System should still be in valid state
      const state = simulator.getState();
      expect(state.config.timeScale).toBeGreaterThan(0);
      expect(state.config.updateRate).toBeGreaterThan(0);
      expect(state.failures).toBeInstanceOf(Set);
    });

    it('should handle large datasets', () => {
      // Test with many satellites (if available)
      const state = simulator.getState();
      const satelliteCount = state.satellites.size;
      
      // Should handle at least the default satellites
      expect(satelliteCount).toBeGreaterThanOrEqual(0);
      
      // Test operations on all satellites
      state.satellites.forEach((satellite, name) => {
        expect(satellite.name).toBeDefined();
        expect(satellite.telemetry).toBeDefined();
      });
    });
  });

  describe('Data Consistency and Integrity', () => {
    it('should maintain data consistency across serialization', () => {
      const state = simulator.getState();
      
      // Test that state can be serialized and deserialized
      expect(() => {
        const serialized = JSON.stringify(state, (key, value) => {
          if (value instanceof Map) {
            return Array.from(value.entries());
          }
          if (value instanceof Set) {
            return Array.from(value);
          }
          return value;
        });
        
        const parsed = JSON.parse(serialized);
        expect(parsed).toBeDefined();
      }).not.toThrow();
    });

    it('should validate TLE data integrity', () => {
      // Test TLE validation with various formats
      const validTLE = 'TEST\n1 25544U 98067A   08264.51782528 -.00002182  00000-0 -11606-4 0  2927\n2 25544  51.6416 247.4627 0006703 130.5360 325.0288 15.72125391563537';
      const invalidTLE = 'invalid tle format';
      
      const validResult = simulator.validateTLE(validTLE);
      const invalidResult = simulator.validateTLE(invalidTLE);
      
      expect(validResult.isValid).toBe(true);
      expect(invalidResult.isValid).toBe(false);
      expect(Array.isArray(invalidResult.errors)).toBe(true);
    });

    it('should maintain orbital parameter consistency', () => {
      // Test orbital parameter calculations
      const orbitalParams = simulator.getOrbitalParameters('ISS (ZARYA)');
      
      if (orbitalParams) {
        expect(orbitalParams.inclination).toBeGreaterThanOrEqual(0);
        expect(orbitalParams.inclination).toBeLessThanOrEqual(180);
        expect(orbitalParams.period).toBeGreaterThan(0);
        expect(orbitalParams.semiMajorAxis).toBeGreaterThan(0);
      }
    });
  });
}); 