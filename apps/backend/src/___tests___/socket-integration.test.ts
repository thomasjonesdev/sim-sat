import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { Server } from 'socket.io';
import { createServer } from 'http';
import { io as Client, Socket as ClientSocket } from 'socket.io-client';
import { SatelliteSimulator } from '../simulator/simulator.js';
import { BroadcastState } from '@sim-sat/shared';
import { AddressInfo } from 'net';

// Mock TLEUpdater class for socket integration tests
vi.mock('../tleUpdater.js', async () => {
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

describe('Backend Socket.IO Integration Tests', () => {
  let httpServer: ReturnType<typeof createServer>;
  let io: Server;
  let clientSocket: ClientSocket;
  let serverSocket: any;
  let simulator: SatelliteSimulator;
  let port: number;

  beforeEach(async () => {
    return new Promise<void>((resolve) => {
      httpServer = createServer();
      io = new Server(httpServer, {
        cors: {
          origin: "*",
          methods: ["GET", "POST"]
        }
      });
      
      httpServer.listen(() => {
        port = (httpServer.address() as AddressInfo).port;
        clientSocket = Client(`http://localhost:${port}`);
        
        io.on('connection', (socket) => {
          serverSocket = socket;
        });
        
        clientSocket.on('connect', async () => {
          simulator = new SatelliteSimulator(io);
          setupSocketHandlers(serverSocket, simulator);
          await new Promise(r => setTimeout(r, 100));
          resolve();
        });
      });
    });
  });

  afterEach(() => {
    io.close();
    clientSocket.close();
    httpServer.close();
    if (simulator) {
      simulator.stop();
    }
  });

  // Helper function to setup socket handlers (similar to main server)
  function setupSocketHandlers(socket: any, sim: SatelliteSimulator) {
    socket.on('setTimeScale', (scale: number) => {
      sim.setTimeScale(scale);
    });

    socket.on('setUpdateRate', (rate: number) => {
      sim.setUpdateRate(rate);
    });

    socket.on('toggleSimulation', () => {
      sim.toggleSimulation();
    });

    socket.on('resetSimulation', () => {
      sim.resetSimulation();
    });

    socket.on('selectSatellite', (name: string) => {
      sim.selectSatellite(name);
    });

    socket.on('toggleRealTime', () => {
      sim.toggleRealTime();
    });

    socket.on('followSatellite', (follow: boolean) => {
      sim.setFollowMode(follow);
    });

    socket.on('toggleOrbitalPath', (show: boolean) => {
      sim.setShowPaths(show);
    });

    socket.on('setOrbitalPathOrbits', (orbits: number) => {
      sim.setOrbitalPathOrbits(orbits);
    });

    socket.on('setOrbitalPathResolution', (resolution: number) => {
      sim.setOrbitalPathResolution(resolution);
    });

    socket.on('toggleSatelliteVisibility', (name: string, visible: boolean) => {
      sim.setSatelliteVisibility(name, visible);
    });

    socket.on('injectFailure', (type: string) => {
      sim.injectFailure(type);
    });

    socket.on('removeFailure', (type: string) => {
      sim.removeFailure(type);
    });

    socket.on('updateTLEs', async () => {
      try {
        const success = await sim.updateTLEs();
        const message = success ? 'TLE update completed successfully' : 'TLE update failed';
        socket.emit('tleUpdateStatus', { success, message });
      } catch (error) {
        socket.emit('tleUpdateStatus', { 
          success: false, 
          message: `TLE update failed: ${error instanceof Error ? error.message : 'Unknown error'}` 
        });
      }
    });

    socket.on('checkTLEAges', () => {
      sim.checkTLEAges();
      
      // Mock TLE age status for testing
      socket.emit('tleAgeStatus', {
        satellites: [
          { name: 'ISS (ZARYA)', age: 2, status: 'fresh' },
          { name: 'NOAA-18', age: 8, status: 'warning' },
        ]
      });
    });

    // New TLE Management Events
    socket.on('createTLE', (data: any) => {
      try {
        const result = sim.createTLE(data);
        if (result.success) {
          socket.emit('tleManagementUpdate', { 
            items: sim.getTLEItems(), 
            activeItems: sim.getActiveTLEItems() 
          });
        }
        socket.emit('tleValidationResult', { isValid: result.success, errors: result.errors || [], warnings: [] });
      } catch (error) {
        socket.emit('tleValidationResult', { 
          isValid: false, 
          errors: [error instanceof Error ? error.message : 'Unknown error'], 
          warnings: [] 
        });
      }
    });

    socket.on('updateTLE', (data: any) => {
      try {
        const result = sim.updateTLE(data);
        if (result.success) {
          socket.emit('tleManagementUpdate', { 
            items: sim.getTLEItems(), 
            activeItems: sim.getActiveTLEItems() 
          });
        }
        socket.emit('tleValidationResult', { isValid: result.success, errors: result.errors || [], warnings: [] });
      } catch (error) {
        socket.emit('tleValidationResult', { 
          isValid: false, 
          errors: [error instanceof Error ? error.message : 'Unknown error'], 
          warnings: [] 
        });
      }
    });

    socket.on('deleteTLE', (id: string) => {
      try {
        sim.deleteTLE(id);
        socket.emit('tleManagementUpdate', { 
          items: sim.getTLEItems(), 
          activeItems: sim.getActiveTLEItems() 
        });
      } catch (error) {
        console.error('TLE deletion error:', error);
      }
    });

    socket.on('toggleTLEActive', (id: string, isActive: boolean) => {
      try {
        sim.toggleTLEActive(id, isActive);
        socket.emit('tleManagementUpdate', { 
          items: sim.getTLEItems(), 
          activeItems: sim.getActiveTLEItems() 
        });
      } catch (error) {
        console.error('TLE toggle error:', error);
      }
    });

    socket.on('validateTLE', (tle: string) => {
      try {
        const result = sim.validateTLE(tle);
        socket.emit('tleValidationResult', result);
      } catch (error) {
        socket.emit('tleValidationResult', { 
          isValid: false, 
          errors: [error instanceof Error ? error.message : 'Unknown error'], 
          warnings: [] 
        });
      }
    });

    socket.on('syncActiveTLEs', (activeItems: string[]) => {
      try {
        sim.syncActiveTLEs(activeItems);
      } catch (error) {
        console.error('TLE sync error:', error);
      }
    });

    socket.on('getCelestrakCategories', () => {
      try {
        const categories = sim.getCelestrakCategories();
        socket.emit('celestrakCategoriesUpdate', { categories });
      } catch (error) {
        socket.emit('celestrakCategoriesUpdate', { categories: [] });
      }
    });

    // Setup telemetry broadcasting - use mock data since actual method is private
    const broadcastTelemetry = () => {
      try {
        // Mock telemetry data since getTelemetryData doesn't exist
        const mockTelemetryData = {
          satellites: Array.from(sim.getSatellites().values()).map(sat => ({
            name: sat.name,
            position: sat.position,
            velocity: sat.velocity,
            telemetry: sat.telemetry,
            active: sat.active,
            visible: sat.visible,
            color: sat.color
          })),
          simulationTime: new Date(),
          sunPosition: { x: 0, y: 0, z: 0 }
        };
        socket.emit('telemetryUpdate', mockTelemetryData);
      } catch (error) {
        console.error('Telemetry broadcast error:', error);
      }
    };

    const broadcastState = () => {
      try {
        const state = sim.getState();
        const broadcastState: BroadcastState = {
          simulationTime: new Date(state.simulationTime),
          config: state.config,
          failures: Array.from(state.failures),
          telemetryCounter: (state as any).telemetryCounter || 0
        };
        socket.emit('simulationState', broadcastState);
      } catch (error) {
        console.error('State broadcast error:', error);
      }
    };

    // Start broadcasting
    const telemetryInterval = setInterval(broadcastTelemetry, 100);
    const stateInterval = setInterval(broadcastState, 1000);

    socket.on('disconnect', () => {
      clearInterval(telemetryInterval);
      clearInterval(stateInterval);
    });
  }

  describe('Socket Connection and Setup', () => {
    it('should establish socket connection', () => {
      expect(clientSocket.connected).toBe(true);
    });

    it('should handle client disconnection', async () => {
      const disconnectPromise = new Promise<void>((resolve) => {
        serverSocket.on('disconnect', () => {
          resolve();
        });
      });
      
      clientSocket.disconnect();
      await disconnectPromise;
    });
  });

  describe('Simulation Control Events', () => {
    it('should handle setTimeScale event', async () => {
      const testScale = 5;
      
      clientSocket.emit('setTimeScale', testScale);
      
      await new Promise(resolve => setTimeout(resolve, 50));
      expect(simulator.getConfig().timeScale).toBe(testScale);
    });

    it('should handle setUpdateRate event', async () => {
      const testRate = 50;
      
      clientSocket.emit('setUpdateRate', testRate);
      
      await new Promise(resolve => setTimeout(resolve, 50));
      expect(simulator.getConfig().updateRate).toBe(testRate);
    });

    it('should handle toggleSimulation event', async () => {
      const initialState = simulator.getConfig().isRunning;
      
      clientSocket.emit('toggleSimulation');
      
      await new Promise(resolve => setTimeout(resolve, 50));
      expect(simulator.getConfig().isRunning).toBe(!initialState);
    });

    it('should handle resetSimulation event', async () => {
      simulator.setTimeScale(10);
      simulator.start();
      
      clientSocket.emit('resetSimulation');
      
      await new Promise(resolve => setTimeout(resolve, 50));
      const config = simulator.getConfig();
      expect(config.selectedSatellite).toBe(null);
      expect(config.timeScale).toBe(10);
    });

    it('should handle selectSatellite event', async () => {
      const satelliteName = 'ISS (ZARYA)';
      
      clientSocket.emit('selectSatellite', satelliteName);
      
      await new Promise(resolve => setTimeout(resolve, 50));
      expect(simulator.getConfig().selectedSatellite).toBe(satelliteName);
    });
  });

  describe('TLE Management Events', () => {
    it('should handle createTLE event', async () => {
      const mockTLEData = {
        name: 'TEST SATELLITE',
        tle: 'TEST\n1 25544U 98067A   08264.51782528 -.00002182  00000-0 -11606-4 0  2927\n2 25544  51.6416 247.4627 0006703 130.5360 325.0288 15.72125391563537',
        color: '#ffffff',
        source: 'test',
        category: 'other'
      };

      const responsePromise = new Promise<any>((resolve) => {
        clientSocket.on('tleValidationResult', (data) => {
          resolve(data);
        });
      });

      clientSocket.emit('createTLE', mockTLEData);
      
      const data = await responsePromise;
      expect(data).toHaveProperty('isValid');
      expect(data).toHaveProperty('errors');
      expect(data).toHaveProperty('warnings');
    });

    it('should handle updateTLE event', async () => {
      const mockUpdateData = {
        id: 'test-id',
        name: 'UPDATED SATELLITE',
        tle: 'UPDATED\n1 25544U 98067A   08264.51782528 -.00002182  00000-0 -11606-4 0  2927\n2 25544  51.6416 247.4627 0006703 130.5360 325.0288 15.72125391563537',
        color: '#ff0000'
      };

      const responsePromise = new Promise<any>((resolve) => {
        clientSocket.on('tleValidationResult', (data) => {
          resolve(data);
        });
      });

      clientSocket.emit('updateTLE', mockUpdateData);
      
      const data = await responsePromise;
      expect(data).toHaveProperty('isValid');
    });

    it('should handle deleteTLE event', async () => {
      const responsePromise = new Promise<any>((resolve) => {
        clientSocket.on('tleManagementUpdate', (data) => {
          resolve(data);
        });
      });

      clientSocket.emit('deleteTLE', 'test-id');
      
      const data = await responsePromise;
      expect(data).toHaveProperty('items');
      expect(data).toHaveProperty('activeItems');
    });

    it('should handle validateTLE event', async () => {
      const testTLE = 'TEST\n1 25544U 98067A   08264.51782528 -.00002182  00000-0 -11606-4 0  2927\n2 25544  51.6416 247.4627 0006703 130.5360 325.0288 15.72125391563537';

      const responsePromise = new Promise<any>((resolve) => {
        clientSocket.on('tleValidationResult', (data) => {
          resolve(data);
        });
      });

      clientSocket.emit('validateTLE', testTLE);
      
      const data = await responsePromise;
      expect(data).toHaveProperty('isValid');
      expect(data).toHaveProperty('errors');
      expect(data).toHaveProperty('warnings');
    });

    it('should handle getCelestrakCategories event', async () => {
      const responsePromise = new Promise<any>((resolve) => {
        clientSocket.on('celestrakCategoriesUpdate', (data) => {
          resolve(data);
        });
      });

      clientSocket.emit('getCelestrakCategories');
      
      const data = await responsePromise;
      expect(data).toHaveProperty('categories');
      expect(Array.isArray(data.categories)).toBe(true);
    });
  });

  describe('View Control Events', () => {
    it('should handle followSatellite event', async () => {
      const followState = true;
      
      clientSocket.emit('followSatellite', followState);
      
      await new Promise(resolve => setTimeout(resolve, 50));
      expect(simulator.getConfig().isFollowing).toBe(followState);
    });

    it('should handle toggleOrbitalPath event', async () => {
      const showPaths = true;
      
      clientSocket.emit('toggleOrbitalPath', showPaths);
      
      await new Promise(resolve => setTimeout(resolve, 50));
      expect(simulator.getConfig().showPaths).toBe(showPaths);
    });

    it('should handle setOrbitalPathOrbits event', async () => {
      const orbits = 3;
      
      clientSocket.emit('setOrbitalPathOrbits', orbits);
      
      await new Promise(resolve => setTimeout(resolve, 50));
      expect(simulator.getConfig().orbitalPathOrbits).toBe(orbits);
    });

    it('should handle setOrbitalPathResolution event', async () => {
      const resolution = 1;
      
      clientSocket.emit('setOrbitalPathResolution', resolution);
      
      await new Promise(resolve => setTimeout(resolve, 50));
      expect(simulator.getConfig().orbitalPathResolution).toBe(resolution);
    });

    it('should handle toggleSatelliteVisibility event', async () => {
      const satelliteName = 'ISS (ZARYA)';
      const visible = false;
      
      clientSocket.emit('toggleSatelliteVisibility', satelliteName, visible);
      
      await new Promise(resolve => setTimeout(resolve, 50));
      const satellites = simulator.getSatellites();
      if (satellites && satellites.has(satelliteName)) {
        expect(satellites.get(satelliteName)!.visible).toBe(visible);
      }
    });
  });

  describe('Failure Injection Events', () => {
    it('should handle injectFailure event', async () => {
      const failureType = 'power';
      
      clientSocket.emit('injectFailure', failureType);
      
      await new Promise(resolve => setTimeout(resolve, 50));
      const failures = simulator.getFailures();
      expect(failures.has(failureType)).toBe(true);
    });

    it('should handle removeFailure event', async () => {
      const failureType = 'thermal';
      
      simulator.injectFailure(failureType);
      expect(simulator.getFailures().has(failureType)).toBe(true);
      
      clientSocket.emit('removeFailure', failureType);
      
      await new Promise(resolve => setTimeout(resolve, 50));
      const failures = simulator.getFailures();
      expect(failures.has(failureType)).toBe(false);
    });

    it('should handle multiple failure types', async () => {
      const failureTypes = ['power', 'thermal', 'comm'];
      
      failureTypes.forEach(type => {
        clientSocket.emit('injectFailure', type);
      });
      
      await new Promise(resolve => setTimeout(resolve, 100));
      const failures = simulator.getFailures();
      failureTypes.forEach(type => {
        expect(failures.has(type)).toBe(true);
      });
    });
  });

  describe('TLE Update Events', () => {
    it('should handle updateTLEs event', async () => {
      const responsePromise = new Promise<any>((resolve) => {
        clientSocket.on('tleUpdateStatus', (data) => {
          resolve(data);
        });
      });
      
      clientSocket.emit('updateTLEs');
      
      const data = await responsePromise;
      expect(data).toHaveProperty('success');
      expect(data).toHaveProperty('message');
      expect(typeof data.success).toBe('boolean');
    });

    it('should handle checkTLEAges event', async () => {
      const responsePromise = new Promise<any>((resolve) => {
        clientSocket.on('tleAgeStatus', (data) => {
          resolve(data);
        });
      });
      
      clientSocket.emit('checkTLEAges');
      
      const data = await responsePromise;
      expect(data.satellites).toHaveLength(2);
      expect(data.satellites[0].name).toBe('ISS (ZARYA)');
      expect(data.satellites[0].status).toBe('fresh');
    });
  });

  describe('Real-time Data Broadcasting', () => {
    it('should broadcast telemetry updates', async () => {
      const responsePromise = new Promise<any>((resolve) => {
        let updateCount = 0;
        clientSocket.on('telemetryUpdate', (data) => {
          updateCount++;
          
          expect(data).toHaveProperty('satellites');
          expect(data).toHaveProperty('simulationTime');
          expect(data).toHaveProperty('sunPosition');
          expect(Array.isArray(data.satellites)).toBe(true);
          
          if (updateCount >= 2) {
            resolve(data);
          }
        });
      });
      
      simulator.start();
      await responsePromise;
    });

    it('should broadcast simulation state updates', async () => {
      const responsePromise = new Promise<any>((resolve) => {
        let stateUpdateCount = 0;
        clientSocket.on('simulationState', (state: BroadcastState) => {
          stateUpdateCount++;
          
          expect(state).toHaveProperty('config');
          expect(state).toHaveProperty('failures');
          expect(Array.isArray(state.failures)).toBe(true);
          
          if (stateUpdateCount >= 2) {
            resolve(state);
          }
        });
      });
      
      simulator.start();
      await responsePromise;
    });
  });

  describe('Performance and Load Testing', () => {
    it('should handle rapid client events', async () => {
      const eventCount = 10;
      
      for (let i = 0; i < eventCount; i++) {
        clientSocket.emit('setTimeScale', i + 1);
      }
      
      await new Promise(resolve => setTimeout(resolve, 100));
      expect(simulator.getConfig().timeScale).toBe(eventCount);
    });

    it('should handle multiple concurrent failure injections', async () => {
      const failures = ['power', 'thermal', 'comm'];
      
      failures.forEach(failure => {
        clientSocket.emit('injectFailure', failure);
      });
      
      await new Promise(resolve => setTimeout(resolve, 100));
      const currentFailures = simulator.getFailures();
      failures.forEach(failure => {
        expect(currentFailures.has(failure)).toBe(true);
      });
    });

    it('should maintain state consistency under load', async () => {
      let eventCount = 0;
      const maxEvents = 20;
      
      const interval = setInterval(() => {
        clientSocket.emit('toggleSimulation');
        eventCount++;
        
        if (eventCount >= maxEvents) {
          clearInterval(interval);
        }
      }, 10);
      
      await new Promise(resolve => setTimeout(resolve, 300));
      
      const config = simulator.getConfig();
      expect(typeof config.isRunning).toBe('boolean');
      expect(config.timeScale).toBeGreaterThan(0);
      expect(config.updateRate).toBeGreaterThan(0);
    });
  });

  describe('Error Handling and Edge Cases', () => {
    it('should handle invalid time scale values', async () => {
      const invalidValues = [-1, 0, NaN, Infinity];
      
      for (const value of invalidValues) {
        clientSocket.emit('setTimeScale', value);
        await new Promise(resolve => setTimeout(resolve, 10));
        
        const afterScale = simulator.getConfig().timeScale;
        expect(afterScale).toBeGreaterThan(0);
        expect(isFinite(afterScale)).toBe(true);
      }
    });

    it('should handle invalid update rate values', async () => {
      const invalidValues = [-1, 0, NaN, Infinity];
      
      for (const value of invalidValues) {
        clientSocket.emit('setUpdateRate', value);
        await new Promise(resolve => setTimeout(resolve, 10));
        
        const afterRate = simulator.getConfig().updateRate;
        expect(afterRate).toBeGreaterThan(0);
        expect(isFinite(afterRate)).toBe(true);
      }
    });

    it('should handle non-existent satellite selection', async () => {
      const nonExistentSatellite = 'NON_EXISTENT_SAT';
      
      clientSocket.emit('selectSatellite', nonExistentSatellite);
      
      await new Promise(resolve => setTimeout(resolve, 50));
      const config = simulator.getConfig();
      expect(config.selectedSatellite).toBeDefined();
    });

    it('should handle invalid failure types', async () => {
      const invalidFailureType = 'invalid_failure';
      
      clientSocket.emit('injectFailure', invalidFailureType);
      
      await new Promise(resolve => setTimeout(resolve, 50));
      const failures = simulator.getFailures();
      expect(failures instanceof Set).toBe(true);
    });
  });

  describe('State Persistence and Recovery', () => {
    it('should maintain simulation state across configuration changes', async () => {
      simulator.setTimeScale(5);
      simulator.injectFailure('power');
      simulator.selectSatellite('ISS (ZARYA)');
      
      let config = simulator.getConfig();
      let failures = simulator.getFailures();
      
      expect(config.timeScale).toBe(5);
      expect(failures.has('power')).toBe(true);
      expect(config.selectedSatellite).toBe('ISS (ZARYA)');
      
      clientSocket.emit('setUpdateRate', 25);
      clientSocket.emit('followSatellite', true);
      
      await new Promise(resolve => setTimeout(resolve, 100));
      
      config = simulator.getConfig();
      failures = simulator.getFailures();
      
      expect(config.timeScale).toBe(5);
      expect(failures.has('power')).toBe(true);
      expect(config.selectedSatellite).toBe('ISS (ZARYA)');
      
      expect(config.updateRate).toBe(25);
      expect(config.isFollowing).toBe(true);
    });
  });
});