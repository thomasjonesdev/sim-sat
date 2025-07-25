import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Server } from 'socket.io';
import { SocketManager, TelemetryUpdateData, OrbitalPathsUpdateData, FrequencyUpdateData, SimulationStateData } from './SocketManager.js';
import { SOCKET_EVENTS } from '@sim-sat/shared';

// Mock Socket.IO
const mockSocket = {
  id: 'test-client-123',
  emit: vi.fn(),
  on: vi.fn(),
  disconnect: vi.fn()
};

const mockIoServer = {
  on: vi.fn(),
  emit: vi.fn(),
  disconnectSockets: vi.fn(),
  sockets: {
    sockets: new Map([['test-client-123', mockSocket]])
  }
};

// Mock performance.now for consistent testing
const mockPerformanceNow = vi.fn();
global.performance = { now: mockPerformanceNow } as any;

describe('SocketManager', () => {
  let socketManager: SocketManager;
  let consoleLogSpy: any;
  let consoleErrorSpy: any;

  beforeEach(() => {
    vi.clearAllMocks();
    mockPerformanceNow.mockReturnValue(1000); // Start at 1 second
    
    // Spy on console methods
    consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    
    socketManager = new SocketManager(mockIoServer as any);
    
    // Simulate client connection to test connected state
    const connectionHandler = mockIoServer.on.mock.calls.find(call => call[0] === 'connection')?.[1];
    if (connectionHandler) {
      connectionHandler(mockSocket);
    }
  });

  afterEach(() => {
    consoleLogSpy.mockRestore();
    consoleErrorSpy.mockRestore();
  });

  describe('Client Connection Management', () => {
    it('should handle client connections', () => {
      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('Client connected: test-client-123')
      );
      expect(socketManager.getConnectedClientsCount()).toBe(1);
      expect(socketManager.hasConnectedClients()).toBe(true);
    });

    it('should handle client disconnections', () => {
      const disconnectHandler = mockSocket.on.mock.calls.find(call => call[0] === 'disconnect')?.[1];
      
      if (disconnectHandler) {
        disconnectHandler();
      }
      
      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('Client disconnected: test-client-123')
      );
    });

    it('should handle socket errors', () => {
      const errorHandler = mockSocket.on.mock.calls.find(call => call[0] === 'error')?.[1];
      const testError = new Error('Test socket error');
      
      if (errorHandler) {
        errorHandler(testError);
      }
      
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        expect.stringContaining('Socket error for client test-client-123:'),
        testError
      );
    });

    it('should handle initial data requests', () => {
      const requestHandler = mockSocket.on.mock.calls.find(call => call[0] === 'requestInitialData')?.[1];
      
      if (requestHandler) {
        requestHandler();
      }
      
      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('Client test-client-123 requested initial data')
      );
    });
  });

  describe('Telemetry Updates', () => {
    it('should emit telemetry updates to connected clients', () => {
      const telemetryData: TelemetryUpdateData = {
        satellites: [{
          name: 'ISS',
          position: { lat: 0, lng: 0, alt: 400 },
          velocity: { x: 1, y: 2, z: 3, magnitude: 3.74 },
          telemetry: {},
          orbitalParameters: {},
          active: true,
          visible: true,
          color: '#00ff00'
        }],
        simulationTime: new Date(),
        sunPosition: { lat: 0, lng: 0, declination: 0, rightAscension: 0 }
      };

      socketManager.emitTelemetryUpdate(telemetryData);

      expect(mockIoServer.emit).toHaveBeenCalledWith(SOCKET_EVENTS.TELEMETRY_UPDATE, telemetryData);
      expect(socketManager.getTelemetryCounter()).toBe(1);
    });

    it('should not emit telemetry updates when no clients connected', () => {
      socketManager.disconnectAllClients();
      
      const telemetryData: TelemetryUpdateData = {
        satellites: [],
        simulationTime: new Date(),
        sunPosition: { lat: 0, lng: 0, declination: 0, rightAscension: 0 }
      };

      socketManager.emitTelemetryUpdate(telemetryData);

      expect(mockIoServer.emit).not.toHaveBeenCalledWith(SOCKET_EVENTS.TELEMETRY_UPDATE, telemetryData);
    });

    it('should log every 100th telemetry update', () => {
      const telemetryData: TelemetryUpdateData = {
        satellites: [],
        simulationTime: new Date(),
        sunPosition: { lat: 0, lng: 0, declination: 0, rightAscension: 0 }
      };

      // Send 100 updates
      for (let i = 0; i < 100; i++) {
        socketManager.emitTelemetryUpdate(telemetryData);
      }

      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('Telemetry update #100 sent to 1 clients')
      );
    });
  });

  describe('Orbital Paths Updates', () => {
    it('should emit orbital paths updates to connected clients', () => {
      const pathsData: OrbitalPathsUpdateData = {
        orbitalPaths: [{
          name: 'ISS',
          coords: [[0, 0, 400], [1, 1, 401]],
          color: '#00ff00'
        }]
      };

      socketManager.emitOrbitalPathsUpdate(pathsData);

      expect(mockIoServer.emit).toHaveBeenCalledWith(SOCKET_EVENTS.ORBITAL_PATHS_UPDATE, pathsData);
      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('Emitting orbital paths: 1 satellites to 1 clients')
      );
    });

    it('should not emit orbital paths when no clients connected', () => {
      socketManager.disconnectAllClients();
      
      const pathsData: OrbitalPathsUpdateData = { orbitalPaths: [] };
      socketManager.emitOrbitalPathsUpdate(pathsData);

      expect(mockIoServer.emit).not.toHaveBeenCalledWith(SOCKET_EVENTS.ORBITAL_PATHS_UPDATE, pathsData);
    });
  });

  describe('Frequency Updates', () => {
    it('should emit frequency updates after 1 second interval', () => {
      // Set initial time
      mockPerformanceNow.mockReturnValue(1000);
      
      // Increment counter
      socketManager.emitTelemetryUpdate({
        satellites: [],
        simulationTime: new Date(),
        sunPosition: { lat: 0, lng: 0, declination: 0, rightAscension: 0 }
      });

      // Move time forward by 1 second
      mockPerformanceNow.mockReturnValue(2000);
      
      socketManager.emitFrequencyUpdate(100, '2023-01-01T00:00:00Z');

      expect(mockIoServer.emit).toHaveBeenCalledWith(SOCKET_EVENTS.FREQUENCY_UPDATE, {
        actualFreq: 1,
        dataPoints: 100,
        simTime: '2023-01-01T00:00:00Z'
      });
      
      expect(socketManager.getTelemetryCounter()).toBe(0); // Reset after frequency update
    });

    it('should not emit frequency updates before 1 second interval', () => {
      mockPerformanceNow.mockReturnValue(1000);
      
      socketManager.emitFrequencyUpdate(100, '2023-01-01T00:00:00Z');

      expect(mockIoServer.emit).not.toHaveBeenCalledWith(SOCKET_EVENTS.FREQUENCY_UPDATE, expect.anything());
    });

    it('should not emit frequency updates when no clients connected', () => {
      socketManager.disconnectAllClients();
      mockPerformanceNow.mockReturnValue(2000);
      
      socketManager.emitFrequencyUpdate(100, '2023-01-01T00:00:00Z');

      expect(mockIoServer.emit).not.toHaveBeenCalledWith(SOCKET_EVENTS.FREQUENCY_UPDATE, expect.anything());
    });
  });

  describe('Simulation State Updates', () => {
    it('should broadcast simulation state to connected clients', () => {
      const stateData: SimulationStateData = {
        config: {
          timeScale: 1,
          updateRate: 30,
          isRunning: true,
          selectedSatellite: null,
          showPaths: false,
          isFollowing: false,
          orbitalPathOrbits: 1,
          orbitalPathResolution: 2
        },
        failures: ['power', 'thermal']
      };

      socketManager.broadcastSimulationState(stateData);

      expect(mockIoServer.emit).toHaveBeenCalledWith(SOCKET_EVENTS.SIMULATION_STATE, stateData);
      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('Broadcasting simulation state to 1 clients'),
        expect.objectContaining({
          isRunning: true,
          timeScale: 1,
          updateRate: 30,
          failures: ['power', 'thermal']
        })
      );
    });

    it('should not broadcast simulation state when no clients connected', () => {
      socketManager.disconnectAllClients();
      
      const stateData: SimulationStateData = {
        config: {
          timeScale: 1,
          updateRate: 30,
          isRunning: true,
          selectedSatellite: null,
          showPaths: false,
          isFollowing: false,
          orbitalPathOrbits: 1,
          orbitalPathResolution: 2
        },
        failures: []
      };

      socketManager.broadcastSimulationState(stateData);

      expect(mockIoServer.emit).not.toHaveBeenCalledWith(SOCKET_EVENTS.SIMULATION_STATE, stateData);
    });
  });

  describe('Initial Data Sending', () => {
    it('should send initial data to specific client', () => {
      const telemetryData: TelemetryUpdateData = {
        satellites: [],
        simulationTime: new Date(),
        sunPosition: { lat: 0, lng: 0, declination: 0, rightAscension: 0 }
      };
      
      const pathsData: OrbitalPathsUpdateData = { orbitalPaths: [] };
      
      const stateData: SimulationStateData = {
        config: {
          timeScale: 1,
          updateRate: 30,
          isRunning: true,
          selectedSatellite: null,
          showPaths: false,
          isFollowing: false,
          orbitalPathOrbits: 1,
          orbitalPathResolution: 2
        },
        failures: []
      };

      socketManager.sendInitialDataToClient(mockSocket as any, telemetryData, pathsData, stateData);

      expect(mockSocket.emit).toHaveBeenCalledWith(SOCKET_EVENTS.TELEMETRY_UPDATE, telemetryData);
      expect(mockSocket.emit).toHaveBeenCalledWith(SOCKET_EVENTS.ORBITAL_PATHS_UPDATE, pathsData);
      expect(mockSocket.emit).toHaveBeenCalledWith(SOCKET_EVENTS.SIMULATION_STATE, stateData);
    });
  });

  describe('Custom Events', () => {
    it('should broadcast custom events to all clients', () => {
      const testData = { test: 'data' };
      
      socketManager.broadcast('custom_event', testData);

      expect(mockIoServer.emit).toHaveBeenCalledWith('custom_event', testData);
      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining("Broadcasting custom event 'custom_event' to 1 clients")
      );
    });

    it('should not broadcast custom events when no clients connected', () => {
      socketManager.disconnectAllClients();
      
      socketManager.broadcast('custom_event', { test: 'data' });

      expect(mockIoServer.emit).not.toHaveBeenCalledWith('custom_event', expect.anything());
    });

    it('should send custom events to specific client', () => {
      const testData = { test: 'data' };
      
      socketManager.sendToClient('test-client-123', 'custom_event', testData);

      expect(mockSocket.emit).toHaveBeenCalledWith('custom_event', testData);
      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining("Sending custom event 'custom_event' to client test-client-123")
      );
    });

    it('should handle sending to non-existent client', () => {
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      
      socketManager.sendToClient('non-existent-client', 'custom_event', { test: 'data' });

      expect(consoleSpy).toHaveBeenCalledWith('Client non-existent-client not found');
      
      consoleSpy.mockRestore();
    });
  });

  describe('Client Information Methods', () => {
    it('should return connected clients count', () => {
      expect(socketManager.getConnectedClientsCount()).toBe(1);
    });

    it('should return connected client IDs', () => {
      expect(socketManager.getConnectedClientIds()).toEqual(['test-client-123']);
    });

    it('should check if clients are connected', () => {
      expect(socketManager.hasConnectedClients()).toBe(true);
      
      socketManager.disconnectAllClients();
      expect(socketManager.hasConnectedClients()).toBe(false);
    });
  });

  describe('Telemetry Counter Management', () => {
    it('should manage telemetry counter', () => {
      expect(socketManager.getTelemetryCounter()).toBe(0);
      
      socketManager.emitTelemetryUpdate({
        satellites: [],
        simulationTime: new Date(),
        sunPosition: { lat: 0, lng: 0, declination: 0, rightAscension: 0 }
      });
      
      expect(socketManager.getTelemetryCounter()).toBe(1);
      
      socketManager.resetTelemetryCounter();
      expect(socketManager.getTelemetryCounter()).toBe(0);
    });
  });

  describe('Client Disconnection', () => {
    it('should disconnect all clients', () => {
      socketManager.disconnectAllClients();

      expect(mockIoServer.disconnectSockets).toHaveBeenCalled();
      expect(socketManager.getConnectedClientsCount()).toBe(0);
      expect(consoleLogSpy).toHaveBeenCalledWith('Disconnecting all 1 clients');
    });
  });

  describe('Error and Success Broadcasting', () => {
    it('should broadcast error messages', () => {
      const error = 'Test error message';
      const details = { code: 500 };
      
      socketManager.broadcastError(error, details);

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        expect.stringContaining('Broadcasting error to 1 clients:'),
        error,
        details
      );
    });

    it('should broadcast success messages', () => {
      const message = 'Test success message';
      const details = { result: 'ok' };
      
      socketManager.broadcastSuccess(message, details);

      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('Broadcasting success to 1 clients:'),
        message
      );
    });

    it('should not broadcast messages when no clients connected', () => {
      socketManager.disconnectAllClients();
      
      socketManager.broadcastError('error');
      socketManager.broadcastSuccess('success');

      // Should not call broadcast method
      expect(mockIoServer.emit).not.toHaveBeenCalledWith('error', expect.anything());
      expect(mockIoServer.emit).not.toHaveBeenCalledWith('success', expect.anything());
    });
  });

  describe('Connection Statistics', () => {
    it('should return connection statistics', () => {
      // Test the basic functionality without relying on exact timing
      const stats = socketManager.getConnectionStats();

      expect(stats.connectedClients).toBe(1);
      expect(stats.telemetryUpdates).toBeGreaterThanOrEqual(0);
      expect(typeof stats.averageUpdatesPerSecond).toBe('number');
      expect(stats.averageUpdatesPerSecond).toBeGreaterThanOrEqual(0);
    });

    it('should handle zero uptime in connection statistics', () => {
      // Same time for both calls
      mockPerformanceNow.mockReturnValue(1000);
      
      const stats = socketManager.getConnectionStats();

      expect(stats.averageUpdatesPerSecond).toBe(0);
    });
  });

  describe('TLE Updates', () => {
    it('should emit TLE update events', () => {
      const testData = { tle: 'test TLE data' };
      
      socketManager.emitTLEUpdate('created', testData);

      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('Emitting TLE created event to 1 clients')
      );
    });

    it('should not emit TLE updates when no clients connected', () => {
      socketManager.disconnectAllClients();
      
      socketManager.emitTLEUpdate('updated', { tle: 'test' });

      // Should not call broadcast
      expect(mockIoServer.emit).not.toHaveBeenCalledWith('tle_updated', expect.anything());
    });

    it('should emit different TLE event types', () => {
      const testData = { tle: 'test' };
      
      socketManager.emitTLEUpdate('created', testData);
      socketManager.emitTLEUpdate('updated', testData);
      socketManager.emitTLEUpdate('deleted', testData);
      socketManager.emitTLEUpdate('activated', testData);
      socketManager.emitTLEUpdate('synced', testData);

      expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('Emitting TLE created event'));
      expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('Emitting TLE updated event'));
      expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('Emitting TLE deleted event'));
      expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('Emitting TLE activated event'));
      expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('Emitting TLE synced event'));
    });
  });

  describe('System Health', () => {
    it('should emit system health information', () => {
      const healthData = {
        memoryUsage: 85.2,
        cpuUsage: 45.1,
        updateRate: 30,
        errors: ['Connection timeout', 'Memory leak detected']
      };
      
      socketManager.emitSystemHealth(healthData);

      // Should broadcast system_health event
      expect(mockIoServer.emit).toHaveBeenCalledWith('system_health', healthData);
    });

    it('should not emit system health when no clients connected', () => {
      socketManager.disconnectAllClients();
      
      const healthData = {
        memoryUsage: 85.2,
        cpuUsage: 45.1,
        updateRate: 30,
        errors: []
      };
      
      socketManager.emitSystemHealth(healthData);

      expect(mockIoServer.emit).not.toHaveBeenCalledWith('system_health', healthData);
    });
  });
}); 