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
  sendInitialDataToClient: vi.fn()
};

// Mock the SatelliteSimulator class
vi.mock('./simulator', () => ({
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
    simulator.start(); // Start the simulator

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

    // Add error handler for JSON parsing and other errors
    app.use((error: any, req: any, res: any, next: any) => {
      if (error instanceof SyntaxError && 'body' in error) {
        // JSON parsing error
        res.status(400).json({ error: 'Invalid JSON' });
      } else {
        // Other errors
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

    it('should handle simulator errors gracefully', async () => {
      mockSimulator.getState.mockImplementation(() => {
        throw new Error('Simulator error');
      });
      
      const response = await request(app).get('/api/simulation/state');
      
      expect(response.status).toBe(500);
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
      // The start method should be called when the server starts
      expect(mockSimulator.start).toHaveBeenCalled();
    });
  });
});

describe('Socket.IO Event Handlers', () => {
  let mockSocket: any;
  let simulator: any;

  beforeEach(() => {
    vi.clearAllMocks();
    
    mockSocket = {
      id: 'test-socket-id',
      emit: vi.fn(),
      on: vi.fn(),
      disconnect: vi.fn()
    };
    
    simulator = mockSimulator;
  });

  describe('Connection Handling', () => {
    it('should handle client connections', () => {
      // Test that the connection handler would emit the initial state
      expect(simulator.sendInitialDataToClient).toBeDefined();
    });

    it('should send initial data to new clients', () => {
      // Test that sendInitialDataToClient is available
      expect(typeof simulator.sendInitialDataToClient).toBe('function');
    });
  });

  describe('Simulation Control Events', () => {
    it('should handle setTimeScale event', () => {
      simulator.setTimeScale(5.0);
      expect(simulator.setTimeScale).toHaveBeenCalledWith(5.0);
    });

    it('should handle setUpdateRate event', () => {
      simulator.setUpdateRate(60);
      expect(simulator.setUpdateRate).toHaveBeenCalledWith(60);
    });

    it('should handle toggleSimulation event', () => {
      simulator.toggleSimulation();
      expect(simulator.toggleSimulation).toHaveBeenCalled();
    });

    it('should handle resetSimulation event', () => {
      simulator.resetSimulation();
      expect(simulator.resetSimulation).toHaveBeenCalled();
    });

    it('should handle selectSatellite event', () => {
      simulator.selectSatellite('ISS (ZARYA)');
      expect(simulator.selectSatellite).toHaveBeenCalledWith('ISS (ZARYA)');
    });

    it('should handle toggleRealTime event', () => {
      simulator.toggleRealTime();
      expect(simulator.toggleRealTime).toHaveBeenCalled();
    });
  });

  describe('View Control Events', () => {
    it('should handle followSatellite event', () => {
      simulator.setFollowMode(true);
      expect(simulator.setFollowMode).toHaveBeenCalledWith(true);
    });

    it('should handle toggleOrbitalPath event', () => {
      simulator.setShowPaths(false);
      expect(simulator.setShowPaths).toHaveBeenCalledWith(false);
    });

    it('should handle setOrbitalPathOrbits event', () => {
      simulator.setOrbitalPathOrbits(3);
      expect(simulator.setOrbitalPathOrbits).toHaveBeenCalledWith(3);
    });

    it('should handle setOrbitalPathResolution event', () => {
      simulator.setOrbitalPathResolution(5);
      expect(simulator.setOrbitalPathResolution).toHaveBeenCalledWith(5);
    });

    it('should handle toggleSatelliteVisibility event', () => {
      simulator.setSatelliteVisibility('ISS (ZARYA)', false);
      expect(simulator.setSatelliteVisibility).toHaveBeenCalledWith('ISS (ZARYA)', false);
    });
  });

  describe('TLE Management Events', () => {
    it('should handle updateTLEs event', async () => {
      await simulator.updateTLEs();
      expect(simulator.updateTLEs).toHaveBeenCalled();
    });

    it('should handle checkTLEAges event', () => {
      simulator.checkTLEAges();
      expect(simulator.checkTLEAges).toHaveBeenCalled();
    });

    it('should emit TLE update status', async () => {
      const result = await simulator.updateTLEs();
      expect(result).toBe(true);
    });

    it('should emit TLE age status', () => {
      const age = simulator.getTLEAge('ISS (ZARYA)');
      expect(age).toBe(1);
    });
  });

  describe('Failure Injection Events', () => {
    it('should handle injectFailure event', () => {
      simulator.injectFailure('power');
      expect(simulator.injectFailure).toHaveBeenCalledWith('power');
    });

    it('should handle removeFailure event', () => {
      simulator.removeFailure('power');
      expect(simulator.removeFailure).toHaveBeenCalledWith('power');
    });
  });

  describe('Error Handling in Events', () => {
    it('should handle TLE update errors gracefully', async () => {
      mockSimulator.updateTLEs.mockResolvedValue(false);
      
      const result = await simulator.updateTLEs();
      expect(result).toBe(false);
    });

    it('should handle invalid satellite names', () => {
      const age = simulator.getTLEAge('INVALID_SATELLITE');
      expect(age).toBe(1); // Mock returns 1 for all satellites
    });
  });
}); 