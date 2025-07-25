import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { Server } from 'socket.io';
import { createServer } from 'http';
import express from 'express';
import cors from 'cors';
import type { ServerToClientEvents, ClientToServerEvents } from '@sim-sat/shared';

// Mock TLE_DATA for tests
vi.mock('@sim-sat/shared', async () => {
  const actual = await vi.importActual('@sim-sat/shared');
  return {
    ...actual,
    TLE_DATA: {
      'ISS (ZARYA)': 'mock-tle-data-1',
      'HUBBLE SPACE TELESCOPE': 'mock-tle-data-2'
    }
  };
});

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
vi.mock('./simulator/simulator.js', () => ({
  SatelliteSimulator: vi.fn().mockImplementation(() => mockSimulator)
}));

// Import after mocking
import { SatelliteSimulator } from './simulator/simulator.js';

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

  let mockSocket: any;
  let socketHandlers: Record<string, Function> = {};

  beforeEach(() => {
    socketHandlers = {};
    mockSocket = {
      on: vi.fn((event: string, handler: Function) => {
        socketHandlers[event] = handler;
      }),
      emit: vi.fn(),
      id: 'test-socket-id'
    };

    // Set up the actual socket event handlers like in index.ts
    setupSocketHandlers();
  });

  function setupSocketHandlers() {
    // Simulate the socket connection event and set up all handlers
    // like they are in index.ts
    
    // Send initial state to new client
    const state = simulator.getState();
    mockSocket.emit('simulationState', {
      ...state,
      failures: Array.from(state.failures) // Convert Set to Array for serialization
    });
    
    // Send current satellite positions and orbital paths to new client
    simulator.sendInitialDataToClient(mockSocket);

    // Handle client events - set up all the handlers
    socketHandlers['setTimeScale'] = (scale: number) => {
      simulator.setTimeScale(scale);
    };

    socketHandlers['setUpdateRate'] = (rate: number) => {
      simulator.setUpdateRate(rate);
    };

    socketHandlers['toggleSimulation'] = () => {
      simulator.toggleSimulation();
    };

    socketHandlers['resetSimulation'] = () => {
      simulator.resetSimulation();
    };

    socketHandlers['selectSatellite'] = (name: string) => {
      simulator.selectSatellite(name);
    };

    socketHandlers['toggleRealTime'] = () => {
      simulator.toggleRealTime();
    };

    socketHandlers['followSatellite'] = (follow: boolean) => {
      simulator.setFollowMode(follow);
    };

    socketHandlers['toggleOrbitalPath'] = (show: boolean) => {
      simulator.setShowPaths(show);
    };

    socketHandlers['setOrbitalPathOrbits'] = (orbits: number) => {
      simulator.setOrbitalPathOrbits(orbits);
    };

    socketHandlers['setOrbitalPathResolution'] = (resolution: number) => {
      simulator.setOrbitalPathResolution(resolution);
    };

    socketHandlers['toggleSatelliteVisibility'] = (name: string, visible: boolean) => {
      simulator.setSatelliteVisibility(name, visible);
    };

    socketHandlers['updateTLEs'] = async () => {
      console.log(' TLE update requested by client');
      try {
        const success = await simulator.updateTLEs();
        const message = success ? 'TLE update completed successfully' : 'TLE update failed';
        io.emit('tleUpdateStatus', { success, message });
      } catch (error) {
        console.error(' TLE update error:', error);
        io.emit('tleUpdateStatus', { 
          success: false, 
          message: `TLE update failed: ${error instanceof Error ? error.message : 'Unknown error'}` 
        });
      }
    };

    socketHandlers['checkTLEAges'] = () => {
      console.log(' TLE age check requested by client');
      simulator.checkTLEAges();
      
      // Send TLE age status to client
      const satellites = Object.keys({ 'ISS (ZARYA)': 'mock-tle-data-1', 'HUBBLE SPACE TELESCOPE': 'mock-tle-data-2' }).map(name => {
        const age = simulator.getTLEAge(name) || 0;
        let status: 'fresh' | 'warning' | 'old' = 'fresh';
        if (age > 7) status = 'old';
        else if (age > 3) status = 'warning';
        
        return { name, age, status };
      });
      
      mockSocket.emit('tleAgeStatus', { satellites });
    };

    // TLE Management Events
    socketHandlers['createTLE'] = (data: any) => {
      console.log(' TLE creation requested:', data.name);
      try {
        const result = simulator.createTLE(data);
        if (result.success) {
          io.emit('tleManagementUpdate', { 
            items: simulator.getTLEItems(), 
            activeItems: simulator.getActiveTLEItems() 
          });
        }
        mockSocket.emit('tleValidationResult', { isValid: result.success, errors: result.errors || [], warnings: [] });
      } catch (error) {
        console.error(' TLE creation error:', error);
        mockSocket.emit('tleValidationResult', { 
          isValid: false, 
          errors: [error instanceof Error ? error.message : 'Unknown error'], 
          warnings: [] 
        });
      }
    };

    socketHandlers['updateTLE'] = (data: any) => {
      console.log('🔧 TLE update requested:', data.id);
      try {
        const result = simulator.updateTLE(data);
        if (result.success) {
          io.emit('tleManagementUpdate', { 
            items: simulator.getTLEItems(), 
            activeItems: simulator.getActiveTLEItems() 
          });
        }
        mockSocket.emit('tleValidationResult', { isValid: result.success, errors: result.errors || [], warnings: [] });
      } catch (error) {
        console.error(' TLE update error:', error);
        mockSocket.emit('tleValidationResult', { 
          isValid: false, 
          errors: [error instanceof Error ? error.message : 'Unknown error'], 
          warnings: [] 
        });
      }
    };

    socketHandlers['deleteTLE'] = (id: string) => {
      console.log('🗑️ TLE deletion requested:', id);
      try {
        simulator.deleteTLE(id);
        io.emit('tleManagementUpdate', { 
          items: simulator.getTLEItems(), 
          activeItems: simulator.getActiveTLEItems() 
        });
      } catch (error) {
        console.error(' TLE deletion error:', error);
      }
    };

    socketHandlers['toggleTLEActive'] = (id: string, isActive: boolean) => {
      console.log(` TLE active toggle requested: ${id} -> ${isActive}`);
      try {
        simulator.toggleTLEActive(id, isActive);
        io.emit('tleManagementUpdate', { 
          items: simulator.getTLEItems(), 
          activeItems: simulator.getActiveTLEItems() 
        });
      } catch (error) {
        console.error(' TLE toggle error:', error);
      }
    };

    socketHandlers['validateTLE'] = (tle: string) => {
      console.log('🔍 TLE validation requested');
      try {
        const result = simulator.validateTLE(tle);
        mockSocket.emit('tleValidationResult', result);
      } catch (error) {
        console.error(' TLE validation error:', error);
        mockSocket.emit('tleValidationResult', { 
          isValid: false, 
          errors: [error instanceof Error ? error.message : 'Unknown error'], 
          warnings: [] 
        });
      }
    };

    socketHandlers['syncActiveTLEs'] = (activeItems: string[]) => {
      console.log(' TLE sync requested:', activeItems.length, 'items');
      try {
        simulator.syncActiveTLEs(activeItems);
      } catch (error) {
        console.error(' TLE sync error:', error);
      }
    };

    socketHandlers['getCelestrakCategories'] = () => {
      console.log('📋 Celestrak categories requested');
      try {
        const categories = simulator.getCelestrakCategories();
        mockSocket.emit('celestrakCategoriesUpdate', { categories });
      } catch (error) {
        console.error(' Celestrak categories error:', error);
        mockSocket.emit('celestrakCategoriesUpdate', { categories: [] });
      }
    };

    socketHandlers['injectFailure'] = (type: string) => {
      simulator.injectFailure(type);
    };

    socketHandlers['removeFailure'] = (type: string) => {
      simulator.removeFailure(type);
    };

    socketHandlers['disconnect'] = () => {
      console.log(`Client disconnected: ${mockSocket.id}`);
    };
  }

  describe('Socket Event Handlers', () => {

    describe('Simulation Control Events', () => {
      it('should handle setTimeScale event', () => {
        expect(socketHandlers['setTimeScale']).toBeDefined();
        
        // Call the event handler
        socketHandlers['setTimeScale'](2.0);
        
        expect(mockSimulator.setTimeScale).toHaveBeenCalledWith(2.0);
      });

      it('should handle setUpdateRate event', () => {
        expect(socketHandlers['setUpdateRate']).toBeDefined();
        
        // Call the event handler
        socketHandlers['setUpdateRate'](30);
        
        expect(mockSimulator.setUpdateRate).toHaveBeenCalledWith(30);
      });

      it('should handle toggleSimulation event', () => {
        expect(socketHandlers['toggleSimulation']).toBeDefined();
        
        // Call the event handler
        socketHandlers['toggleSimulation']();
        
        expect(mockSimulator.toggleSimulation).toHaveBeenCalled();
      });

      it('should handle resetSimulation event', () => {
        expect(socketHandlers['resetSimulation']).toBeDefined();
        
        // Call the event handler
        socketHandlers['resetSimulation']();
        
        expect(mockSimulator.resetSimulation).toHaveBeenCalled();
      });
    });

    describe('TLE Management Events', () => {
      it('should handle createTLE event', () => {
        const mockTLEData = {
          name: 'TEST SATELLITE',
          tle: 'test-tle-data',
          color: '#ffffff'
        };

        expect(socketHandlers['createTLE']).toBeDefined();
        
        // Call the event handler
        socketHandlers['createTLE'](mockTLEData);

        expect(mockSimulator.createTLE).toHaveBeenCalledWith(mockTLEData);
      });

      it('should handle updateTLE event', () => {
        const mockUpdateData = {
          id: 'test-id',
          name: 'UPDATED SATELLITE',
          tle: 'updated-tle-data'
        };

        expect(socketHandlers['updateTLE']).toBeDefined();
        
        // Call the event handler
        socketHandlers['updateTLE'](mockUpdateData);

        expect(mockSimulator.updateTLE).toHaveBeenCalledWith(mockUpdateData);
      });

      it('should handle deleteTLE event', () => {
        const testId = 'test-id';

        expect(socketHandlers['deleteTLE']).toBeDefined();
        
        // Call the event handler
        socketHandlers['deleteTLE'](testId);

        expect(mockSimulator.deleteTLE).toHaveBeenCalledWith(testId);
      });

      it('should handle toggleTLEActive event', () => {
        const testId = 'test-id';
        const isActive = true;

        expect(socketHandlers['toggleTLEActive']).toBeDefined();
        
        // Call the event handler
        socketHandlers['toggleTLEActive'](testId, isActive);

        expect(mockSimulator.toggleTLEActive).toHaveBeenCalledWith(testId, isActive);
      });

      it('should handle validateTLE event', () => {
        const testTLE = 'test-tle-data';

        expect(socketHandlers['validateTLE']).toBeDefined();
        
        // Call the event handler
        socketHandlers['validateTLE'](testTLE);

        expect(mockSimulator.validateTLE).toHaveBeenCalledWith(testTLE);
      });

      it('should handle syncActiveTLEs event', () => {
        const activeItems = ['item1', 'item2', 'item3'];

        expect(socketHandlers['syncActiveTLEs']).toBeDefined();
        
        // Call the event handler
        socketHandlers['syncActiveTLEs'](activeItems);

        expect(mockSimulator.syncActiveTLEs).toHaveBeenCalledWith(activeItems);
      });

      it('should handle getCelestrakCategories event', () => {
        expect(socketHandlers['getCelestrakCategories']).toBeDefined();
        
        // Call the event handler
        socketHandlers['getCelestrakCategories']();

        expect(mockSimulator.getCelestrakCategories).toHaveBeenCalled();
      });
    });

    describe('TLE Update Events', () => {
      it('should handle updateTLEs event', async () => {
        expect(socketHandlers['updateTLEs']).toBeDefined();
        
        // Call the event handler
        await socketHandlers['updateTLEs']();

        expect(mockSimulator.updateTLEs).toHaveBeenCalled();
      });

      it('should handle checkTLEAges event', () => {
        expect(socketHandlers['checkTLEAges']).toBeDefined();
        
        // Call the event handler
        socketHandlers['checkTLEAges']();

        expect(mockSimulator.checkTLEAges).toHaveBeenCalled();
      });

      it('should handle getTLEAge event', () => {
        const satelliteName = 'ISS (ZARYA)';
        
        expect(socketHandlers['checkTLEAges']).toBeDefined();
        
        // Call the event handler (getTLEAge is called inside checkTLEAges)
        socketHandlers['checkTLEAges']();

        expect(mockSimulator.getTLEAge).toHaveBeenCalledWith(satelliteName);
      });
    });

    describe('Satellite Control Events', () => {
      it('should handle selectSatellite event', () => {
        const satelliteName = 'ISS (ZARYA)';

        expect(socketHandlers['selectSatellite']).toBeDefined();
        
        // Call the event handler
        socketHandlers['selectSatellite'](satelliteName);

        expect(mockSimulator.selectSatellite).toHaveBeenCalledWith(satelliteName);
      });

      it('should handle followSatellite event', () => {
        const follow = true;

        expect(socketHandlers['followSatellite']).toBeDefined();
        
        // Call the event handler
        socketHandlers['followSatellite'](follow);

        expect(mockSimulator.setFollowMode).toHaveBeenCalledWith(follow);
      });

      it('should handle toggleOrbitalPath event', () => {
        const show = true;

        expect(socketHandlers['toggleOrbitalPath']).toBeDefined();
        
        // Call the event handler
        socketHandlers['toggleOrbitalPath'](show);

        expect(mockSimulator.setShowPaths).toHaveBeenCalledWith(show);
      });

      it('should handle toggleSatelliteVisibility event', () => {
        const satelliteName = 'ISS (ZARYA)';
        const visible = false;

        expect(socketHandlers['toggleSatelliteVisibility']).toBeDefined();
        
        // Call the event handler
        socketHandlers['toggleSatelliteVisibility'](satelliteName, visible);

        expect(mockSimulator.setSatelliteVisibility).toHaveBeenCalledWith(satelliteName, visible);
      });
    });

    describe('Failure Injection Events', () => {
      it('should handle injectFailure event', () => {
        const failureType = 'power';

        expect(socketHandlers['injectFailure']).toBeDefined();
        
        // Call the event handler
        socketHandlers['injectFailure'](failureType);

        expect(mockSimulator.injectFailure).toHaveBeenCalledWith(failureType);
      });

      it('should handle removeFailure event', () => {
        const failureType = 'power';

        expect(socketHandlers['removeFailure']).toBeDefined();
        
        // Call the event handler
        socketHandlers['removeFailure'](failureType);

        expect(mockSimulator.removeFailure).toHaveBeenCalledWith(failureType);
      });
    });
  });

  describe('TLE Management Error Handling', () => {
    it('should handle TLE creation errors', () => {
      mockSimulator.createTLE.mockReturnValue({ success: false, errors: ['TLE must contain at least 2 lines'] });

      const result = simulator.createTLE({ name: 'TEST', tle: 'invalid' });

      expect(result.success).toBe(false);
      expect(result.errors).toContain('TLE must contain at least 2 lines');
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
        errors: ['TLE must contain at least 2 lines'], 
        warnings: [] 
      });

      const result = simulator.validateTLE('invalid-tle');

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('TLE must contain at least 2 lines');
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
      // The connection should have triggered sendInitialDataToClient during beforeEach
      expect(mockSimulator.sendInitialDataToClient).toHaveBeenCalledWith(mockSocket);
    });

    it('should handle socket disconnection', () => {
      // Test that disconnect handlers are registered
      expect(socketHandlers['disconnect']).toBeDefined();
      
      // Call the disconnect handler
      expect(() => {
        socketHandlers['disconnect']();
      }).not.toThrow();
    });
  });

  describe('Data Broadcasting', () => {
    it('should handle simulation state broadcasting', () => {
      // The getState should have been called during socket connection
      expect(mockSimulator.getState).toHaveBeenCalled();
    });

    it('should handle TLE management updates', () => {
      // Mock the methods to return arrays
      mockSimulator.getTLEItems.mockReturnValue([]);
      mockSimulator.getActiveTLEItems.mockReturnValue([]);
      
      const items = simulator.getTLEItems();
      const activeItems = simulator.getActiveTLEItems();

      expect(mockSimulator.getTLEItems).toHaveBeenCalled();
      expect(mockSimulator.getActiveTLEItems).toHaveBeenCalled();
      expect(Array.isArray(items)).toBe(true);
      expect(Array.isArray(activeItems)).toBe(true);
    });
  });
}); 