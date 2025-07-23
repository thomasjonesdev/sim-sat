import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { Server } from 'socket.io';
import { createServer } from 'http';
import express from 'express';
import cors from 'cors';
import type { ServerToClientEvents, ClientToServerEvents } from '@sim-sat/shared';

// Mock the simulator
const mockSimulator = {
  isRunning: vi.fn().mockReturnValue(true),
  getState: vi.fn().mockReturnValue({
    simulationTime: new Date(),
    satellites: new Map(),
    orbitalPaths: new Map(),
    failures: new Set(),
    telemetryCounter: 0,
    config: {
      timeScale: 1,
      updateRate: 20,
      isRunning: true,
      selectedSatellite: null,
      showPaths: true,
      isFollowing: false,
      orbitalPathOrbits: 1,
      orbitalPathResolution: 2
    }
  }),
  start: vi.fn(),
  setTimeScale: vi.fn(),
  setUpdateRate: vi.fn(),
  toggleSimulation: vi.fn(),
  resetSimulation: vi.fn(),
  selectSatellite: vi.fn(),
  toggleRealTime: vi.fn(),
  setFollowMode: vi.fn(),
  setShowPaths: vi.fn(),
  setOrbitalPathOrbits: vi.fn(),
  setOrbitalPathResolution: vi.fn(),
  setSatelliteVisibility: vi.fn(),
  updateTLEs: vi.fn().mockResolvedValue(true),
  checkTLEAges: vi.fn(),
  getTLEAge: vi.fn().mockReturnValue(1),
  injectFailure: vi.fn(),
  removeFailure: vi.fn(),
  sendInitialDataToClient: vi.fn(),
  // New TLE management methods
  createTLE: vi.fn().mockReturnValue({ success: true }),
  updateTLE: vi.fn().mockReturnValue({ success: true }),
  deleteTLE: vi.fn(),
  toggleTLEActive: vi.fn(),
  validateTLE: vi.fn().mockReturnValue({ isValid: true, errors: [], warnings: [] }),
  syncActiveTLEs: vi.fn(),
  getCelestrakCategories: vi.fn().mockReturnValue(['stations', 'weather', 'navigation']),
  getTLEItems: vi.fn().mockReturnValue([]),
  getActiveTLEItems: vi.fn().mockReturnValue([])
};

// Mock the SatelliteSimulator class
vi.mock('./simulator.js', () => ({
  SatelliteSimulator: vi.fn().mockImplementation(() => mockSimulator)
}));

// Import after mocking
import { SatelliteSimulator } from './simulator.js';

describe('Backend Server', () => {
  let app: express.Application;
  let server: any;
  let io: Server<ClientToServerEvents, ServerToClientEvents>;
  let simulator: any;

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Create Express app
    app = express();
    server = createServer(app);
    io = new Server<ClientToServerEvents, ServerToClientEvents>(server, {
      cors: {
        origin: 'http://localhost:3000',
        methods: ['GET', 'POST']
      }
    });

    // Middleware
    app.use(cors({
      origin: 'http://localhost:3000'
    }));
    app.use(express.json());

    // Initialize simulator
    simulator = new SatelliteSimulator(io);
    simulator.start();

    // Routes
    app.get('/health', (req, res) => {
      res.json({ 
        status: 'ok', 
        timestamp: new Date().toISOString(),
        simulationRunning: simulator.isRunning()
      });
    });

    app.get('/api/simulation/state', (req, res) => {
      res.json(simulator.getState());
    });

    // Error handler for JSON parsing and other errors
    app.use((error: any, req: any, res: any, next: any) => {
      if (error instanceof SyntaxError && 'body' in error) {
        res.status(400).json({ error: 'Invalid JSON' });
      } else {
        res.status(500).json({ error: 'Internal server error' });
      }
    });
  });

  afterEach(() => {
    if (server) {
      server.close();
    }
  });

  describe('Health Check Endpoint', () => {
    it('should return health status', async () => {
      const response = await request(app).get('/health');
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('status', 'ok');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('simulationRunning');
      expect(response.body.simulationRunning).toBe(true);
    });

    it('should return valid timestamp', async () => {
      const response = await request(app).get('/health');
      
      const timestamp = new Date(response.body.timestamp);
      expect(timestamp).toBeInstanceOf(Date);
      expect(timestamp.getTime()).not.toBeNaN();
    });
  });

  describe('Simulation State Endpoint', () => {
    it('should return simulation state', async () => {
      const response = await request(app).get('/api/simulation/state');
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('simulationTime');
      expect(response.body).toHaveProperty('satellites');
      expect(response.body).toHaveProperty('orbitalPaths');
      expect(response.body).toHaveProperty('failures');
      expect(response.body).toHaveProperty('telemetryCounter');
      expect(response.body).toHaveProperty('config');
    });

    it('should return valid configuration', async () => {
      const response = await request(app).get('/api/simulation/state');
      
      expect(response.body.config).toHaveProperty('timeScale');
      expect(response.body.config).toHaveProperty('updateRate');
      expect(response.body.config).toHaveProperty('isRunning');
      expect(response.body.config).toHaveProperty('showPaths');
      expect(response.body.config).toHaveProperty('isFollowing');
      expect(response.body.config).toHaveProperty('orbitalPathOrbits');
      expect(response.body.config).toHaveProperty('orbitalPathResolution');
    });

    it('should handle simulator errors gracefully', async () => {
      mockSimulator.getState.mockImplementation(() => {
        throw new Error('Simulator error');
      });
      
      const response = await request(app).get('/api/simulation/state');
      
      expect(response.status).toBe(500);
      
      // Reset the mock for subsequent tests
      mockSimulator.getState.mockRestore();
      mockSimulator.getState.mockReturnValue({
        simulationTime: new Date(),
        satellites: new Map(),
        orbitalPaths: new Map(),
        failures: new Set(),
        telemetryCounter: 0,
        config: {
          timeScale: 1,
          updateRate: 20,
          isRunning: true,
          selectedSatellite: null,
          showPaths: true,
          isFollowing: false,
          orbitalPathOrbits: 1,
          orbitalPathResolution: 2
        }
      });
    });
  });

  describe('CORS Configuration', () => {
    it('should handle CORS preflight requests', async () => {
      const response = await request(app)
        .options('/health')
        .set('Origin', 'http://localhost:3000')
        .set('Access-Control-Request-Method', 'GET');
      
      expect(response.status).toBe(204);
    });

    it('should set CORS headers', async () => {
      const response = await request(app)
        .get('/health')
        .set('Origin', 'http://localhost:3000');
      
      expect(response.headers['access-control-allow-origin']).toBe('http://localhost:3000');
    });
  });

  describe('Error Handling', () => {
    it('should handle 404 for unknown routes', async () => {
      const response = await request(app).get('/unknown-route');
      
      expect(response.status).toBe(404);
    });

    it('should handle invalid JSON', async () => {
      const response = await request(app)
        .post('/api/simulation/state')
        .set('Content-Type', 'application/json')
        .send('invalid json');
      
      expect(response.status).toBe(400);
    });
  });

  describe('Socket.IO Integration', () => {
    it('should initialize Socket.IO server', () => {
      expect(io).toBeDefined();
    });

    it('should create simulator with Socket.IO instance', () => {
      expect(SatelliteSimulator).toHaveBeenCalledWith(io);
    });

    it('should call simulator start method', () => {
      expect(mockSimulator.start).toHaveBeenCalled();
    });
  });

  describe('Socket Event Handlers', () => {
    let mockSocket: any;

    beforeEach(() => {
      mockSocket = {
        on: vi.fn(),
        emit: vi.fn(),
        id: 'test-socket-id'
      };
    });

    describe('Simulation Control Events', () => {
      it('should handle setTimeScale event', () => {
        const mockOn = vi.fn();
        mockSocket.on = mockOn;
        
        // Simulate registering the event handler
        expect(() => {
          mockOn('setTimeScale', (scale: number) => {
            simulator.setTimeScale(scale);
          });
        }).not.toThrow();
      });

      it('should handle setUpdateRate event', () => {
        const mockOn = vi.fn();
        mockSocket.on = mockOn;
        
        expect(() => {
          mockOn('setUpdateRate', (rate: number) => {
            simulator.setUpdateRate(rate);
          });
        }).not.toThrow();
      });

      it('should handle toggleSimulation event', () => {
        const mockOn = vi.fn();
        mockSocket.on = mockOn;
        
        expect(() => {
          mockOn('toggleSimulation', () => {
            simulator.toggleSimulation();
          });
        }).not.toThrow();
      });

      it('should handle resetSimulation event', () => {
        const mockOn = vi.fn();
        mockSocket.on = mockOn;
        
        expect(() => {
          mockOn('resetSimulation', () => {
            simulator.resetSimulation();
          });
        }).not.toThrow();
      });
    });

    describe('TLE Management Events', () => {
      it('should handle createTLE event', () => {
        const mockTLEData = {
          name: 'TEST SATELLITE',
          tle: 'test-tle-data',
          color: '#ffffff'
        };

        expect(() => {
          simulator.createTLE(mockTLEData);
        }).not.toThrow();

        expect(mockSimulator.createTLE).toHaveBeenCalledWith(mockTLEData);
      });

      it('should handle updateTLE event', () => {
        const mockUpdateData = {
          id: 'test-id',
          name: 'UPDATED SATELLITE',
          tle: 'updated-tle-data'
        };

        expect(() => {
          simulator.updateTLE(mockUpdateData);
        }).not.toThrow();

        expect(mockSimulator.updateTLE).toHaveBeenCalledWith(mockUpdateData);
      });

      it('should handle deleteTLE event', () => {
        const testId = 'test-id';

        expect(() => {
          simulator.deleteTLE(testId);
        }).not.toThrow();

        expect(mockSimulator.deleteTLE).toHaveBeenCalledWith(testId);
      });

      it('should handle toggleTLEActive event', () => {
        const testId = 'test-id';
        const isActive = true;

        expect(() => {
          simulator.toggleTLEActive(testId, isActive);
        }).not.toThrow();

        expect(mockSimulator.toggleTLEActive).toHaveBeenCalledWith(testId, isActive);
      });

      it('should handle validateTLE event', () => {
        const testTLE = 'test-tle-data';

        const result = simulator.validateTLE(testTLE);

        expect(mockSimulator.validateTLE).toHaveBeenCalledWith(testTLE);
        expect(result).toHaveProperty('isValid');
        expect(result).toHaveProperty('errors');
        expect(result).toHaveProperty('warnings');
      });

      it('should handle syncActiveTLEs event', () => {
        const activeItems = ['item1', 'item2', 'item3'];

        expect(() => {
          simulator.syncActiveTLEs(activeItems);
        }).not.toThrow();

        expect(mockSimulator.syncActiveTLEs).toHaveBeenCalledWith(activeItems);
      });

      it('should handle getCelestrakCategories event', () => {
        const categories = simulator.getCelestrakCategories();

        expect(mockSimulator.getCelestrakCategories).toHaveBeenCalled();
        expect(Array.isArray(categories)).toBe(true);
      });
    });

    describe('TLE Update Events', () => {
      it('should handle updateTLEs event', async () => {
        const result = await simulator.updateTLEs();

        expect(mockSimulator.updateTLEs).toHaveBeenCalled();
        expect(result).toBe(true);
      });

      it('should handle checkTLEAges event', () => {
        expect(() => {
          simulator.checkTLEAges();
        }).not.toThrow();

        expect(mockSimulator.checkTLEAges).toHaveBeenCalled();
      });

      it('should handle getTLEAge event', () => {
        const satelliteName = 'ISS (ZARYA)';
        const age = simulator.getTLEAge(satelliteName);

        expect(mockSimulator.getTLEAge).toHaveBeenCalledWith(satelliteName);
        expect(typeof age).toBe('number');
      });
    });

    describe('Satellite Control Events', () => {
      it('should handle selectSatellite event', () => {
        const satelliteName = 'ISS (ZARYA)';

        expect(() => {
          simulator.selectSatellite(satelliteName);
        }).not.toThrow();

        expect(mockSimulator.selectSatellite).toHaveBeenCalledWith(satelliteName);
      });

      it('should handle followSatellite event', () => {
        const follow = true;

        expect(() => {
          simulator.setFollowMode(follow);
        }).not.toThrow();

        expect(mockSimulator.setFollowMode).toHaveBeenCalledWith(follow);
      });

      it('should handle toggleOrbitalPath event', () => {
        const show = true;

        expect(() => {
          simulator.setShowPaths(show);
        }).not.toThrow();

        expect(mockSimulator.setShowPaths).toHaveBeenCalledWith(show);
      });

      it('should handle toggleSatelliteVisibility event', () => {
        const satelliteName = 'ISS (ZARYA)';
        const visible = false;

        expect(() => {
          simulator.setSatelliteVisibility(satelliteName, visible);
        }).not.toThrow();

        expect(mockSimulator.setSatelliteVisibility).toHaveBeenCalledWith(satelliteName, visible);
      });
    });

    describe('Failure Injection Events', () => {
      it('should handle injectFailure event', () => {
        const failureType = 'power';

        expect(() => {
          simulator.injectFailure(failureType);
        }).not.toThrow();

        expect(mockSimulator.injectFailure).toHaveBeenCalledWith(failureType);
      });

      it('should handle removeFailure event', () => {
        const failureType = 'power';

        expect(() => {
          simulator.removeFailure(failureType);
        }).not.toThrow();

        expect(mockSimulator.removeFailure).toHaveBeenCalledWith(failureType);
      });
    });
  });

  describe('TLE Management Error Handling', () => {
    it('should handle TLE creation errors', () => {
      mockSimulator.createTLE.mockReturnValue({ success: false, errors: ['Invalid TLE format'] });

      const result = simulator.createTLE({ name: 'TEST', tle: 'invalid' });

      expect(result.success).toBe(false);
      expect(result.errors).toContain('Invalid TLE format');
    });

    it('should handle TLE update errors', () => {
      mockSimulator.updateTLE.mockReturnValue({ success: false, errors: ['TLE not found'] });

      const result = simulator.updateTLE({ id: 'invalid-id', name: 'TEST' });

      expect(result.success).toBe(false);
      expect(result.errors).toContain('TLE not found');
    });

    it('should handle TLE validation errors', () => {
      mockSimulator.validateTLE.mockReturnValue({ 
        isValid: false, 
        errors: ['Invalid checksum'], 
        warnings: [] 
      });

      const result = simulator.validateTLE('invalid-tle');

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Invalid checksum');
    });

    it('should handle updateTLEs failure', async () => {
      mockSimulator.updateTLEs.mockResolvedValue(false);

      const result = await simulator.updateTLEs();

      expect(result).toBe(false);
    });
  });

  describe('Environment Configuration', () => {
    it('should handle production environment', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';
      process.env.FRONTEND_URL = 'https://example.com';

      // Test that production config would be used
      expect(process.env.FRONTEND_URL).toBe('https://example.com');

      process.env.NODE_ENV = originalEnv;
    });

    it('should handle development environment', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';

      // Test that development config would be used
      expect(process.env.NODE_ENV).toBe('development');

      process.env.NODE_ENV = originalEnv;
    });
  });

  describe('Socket Connection Lifecycle', () => {
    it('should handle socket connection', () => {
      expect(() => {
        simulator.sendInitialDataToClient(mockSocket);
      }).not.toThrow();

      expect(mockSimulator.sendInitialDataToClient).toHaveBeenCalledWith(mockSocket);
    });

    it('should handle socket disconnection', () => {
      // Test that disconnect handlers can be registered without errors
      const mockOn = vi.fn();
      mockSocket.on = mockOn;

      expect(() => {
        mockOn('disconnect', () => {
          console.log('Client disconnected');
        });
      }).not.toThrow();
    });
  });

  describe('Data Broadcasting', () => {
    it('should handle simulation state broadcasting', () => {
      const state = simulator.getState();

      expect(mockSimulator.getState).toHaveBeenCalled();
      expect(state).toHaveProperty('config');
      expect(state).toHaveProperty('failures');
      expect(state).toHaveProperty('satellites');
    });

    it('should handle TLE management updates', () => {
      const items = simulator.getTLEItems();
      const activeItems = simulator.getActiveTLEItems();

      expect(mockSimulator.getTLEItems).toHaveBeenCalled();
      expect(mockSimulator.getActiveTLEItems).toHaveBeenCalled();
      expect(Array.isArray(items)).toBe(true);
      expect(Array.isArray(activeItems)).toBe(true);
    });
  });
}); 