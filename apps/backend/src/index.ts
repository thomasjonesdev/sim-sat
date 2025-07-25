import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { SatelliteSimulator } from './simulator/simulator.js';
import type { ServerToClientEvents, ClientToServerEvents } from '@sim-sat/shared';
import { TLE_DATA } from '@sim-sat/shared';

const app = express();
const server = createServer(app);
// Configure CORS origins
const getAllowedOrigins = () => {
  if (process.env.NODE_ENV === 'production') {
    // In production, allow the deployed frontend URL
    const frontendUrl = process.env.FRONTEND_URL;
    if (frontendUrl) {
      console.log(` Production CORS allowing origin: ${frontendUrl}`);
      return frontendUrl;
    }
    // Fallback for production (should not happen with proper deployment)
    console.warn('FRONTEND_URL not set in production, using default');
    return 'https://your-cloud-run-frontend.a.run.app';
  }
  // In development, allow localhost
  console.log('🛠️ Development CORS allowing origin: http://localhost:3000');
  return 'http://localhost:3000';
};

const allowedOrigins = getAllowedOrigins();
const io = new Server<ClientToServerEvents, ServerToClientEvents>(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST']
  }
});

console.log(` Socket.IO CORS configured for origin: ${allowedOrigins}`);

// Middleware
app.use(cors({
  origin: allowedOrigins
}));

console.log(` Express CORS configured for origin: ${allowedOrigins}`);
app.use(express.json());

// Initialize satellite simulator
const simulator = new SatelliteSimulator(io);

// Basic health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    simulationRunning: simulator.isRunning()
  });
});

// Get current simulation state
app.get('/api/simulation/state', (req, res) => {
  try {
    res.json(simulator.getState());
  } catch (error) {
    console.error('Error getting simulation state:', error);
    res.status(500).json({ error: 'Failed to get simulation state' });
  }
});

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}`);

  // Send initial state to new client
  const state = simulator.getState();
  socket.emit('simulationState', {
    ...state,
    failures: Array.from(state.failures) // Convert Set to Array for serialization
  });
  
  // Send current satellite positions and orbital paths to new client
  simulator.sendInitialDataToClient(socket);

  // Handle client events
  socket.on('setTimeScale', (scale: number) => {
    simulator.setTimeScale(scale);
  });

  socket.on('setUpdateRate', (rate: number) => {
    simulator.setUpdateRate(rate);
  });

  socket.on('toggleSimulation', () => {
    simulator.toggleSimulation();
  });

  socket.on('resetSimulation', () => {
    simulator.resetSimulation();
  });

  socket.on('selectSatellite', (name: string) => {
    simulator.selectSatellite(name);
  });

  socket.on('toggleRealTime', () => {
    simulator.toggleRealTime();
  });

  socket.on('followSatellite', (follow: boolean) => {
    simulator.setFollowMode(follow);
  });

  socket.on('toggleOrbitalPath', (show: boolean) => {
    simulator.setShowPaths(show);
  });

  socket.on('setOrbitalPathOrbits', (orbits: number) => {
    simulator.setOrbitalPathOrbits(orbits);
  });

  socket.on('setOrbitalPathResolution', (resolution: number) => {
    simulator.setOrbitalPathResolution(resolution);
  });

  socket.on('toggleSatelliteVisibility', (name: string, visible: boolean) => {
    simulator.setSatelliteVisibility(name, visible);
  });

  socket.on('updateTLEs', async () => {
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
  });

  socket.on('checkTLEAges', () => {
    console.log(' TLE age check requested by client');
    simulator.checkTLEAges();
    
    // Send TLE age status to client
    const satellites = Object.keys(TLE_DATA).map(name => {
      const age = simulator.getTLEAge(name) || 0;
      let status: 'fresh' | 'warning' | 'old' = 'fresh';
      if (age > 7) status = 'old';
      else if (age > 3) status = 'warning';
      
      return { name, age, status };
    });
    
    socket.emit('tleAgeStatus', { satellites });
  });

  // TLE Management Events
  socket.on('createTLE', (data: any) => {
    console.log(' TLE creation requested:', data.name);
    try {
      const result = simulator.createTLE(data);
      if (result.success) {
        io.emit('tleManagementUpdate', { 
          items: simulator.getTLEItems(), 
          activeItems: simulator.getActiveTLEItems() 
        });
      }
      socket.emit('tleValidationResult', { isValid: result.success, errors: result.errors || [], warnings: [] });
    } catch (error) {
      console.error(' TLE creation error:', error);
      socket.emit('tleValidationResult', { 
        isValid: false, 
        errors: [error instanceof Error ? error.message : 'Unknown error'], 
        warnings: [] 
      });
    }
  });

  socket.on('updateTLE', (data: any) => {
    console.log('🔧 TLE update requested:', data.id);
    try {
      const result = simulator.updateTLE(data);
      if (result.success) {
        io.emit('tleManagementUpdate', { 
          items: simulator.getTLEItems(), 
          activeItems: simulator.getActiveTLEItems() 
        });
      }
      socket.emit('tleValidationResult', { isValid: result.success, errors: result.errors || [], warnings: [] });
    } catch (error) {
      console.error(' TLE update error:', error);
      socket.emit('tleValidationResult', { 
        isValid: false, 
        errors: [error instanceof Error ? error.message : 'Unknown error'], 
        warnings: [] 
      });
    }
  });

  socket.on('deleteTLE', (id: string) => {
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
  });

  socket.on('toggleTLEActive', (id: string, isActive: boolean) => {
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
  });

  socket.on('validateTLE', (tle: string) => {
    console.log('🔍 TLE validation requested');
    try {
      const result = simulator.validateTLE(tle);
      socket.emit('tleValidationResult', result);
    } catch (error) {
      console.error(' TLE validation error:', error);
      socket.emit('tleValidationResult', { 
        isValid: false, 
        errors: [error instanceof Error ? error.message : 'Unknown error'], 
        warnings: [] 
      });
    }
  });

  socket.on('syncActiveTLEs', (activeItems: string[]) => {
    console.log(' TLE sync requested:', activeItems.length, 'items');
    try {
      simulator.syncActiveTLEs(activeItems);
    } catch (error) {
      console.error(' TLE sync error:', error);
    }
  });

  socket.on('getCelestrakCategories', () => {
    console.log('📋 Celestrak categories requested');
    try {
      const categories = simulator.getCelestrakCategories();
      socket.emit('celestrakCategoriesUpdate', { categories });
    } catch (error) {
      console.error(' Celestrak categories error:', error);
      socket.emit('celestrakCategoriesUpdate', { categories: [] });
    }
  });

  socket.on('importTLEs', (data: any) => {
    console.log('📥 TLE import requested:', data);
    // This would be implemented for importing from Celestrak
    // For now, just acknowledge the request
    socket.emit('tleValidationResult', { 
      isValid: false, 
      errors: ['Import functionality not yet implemented'], 
      warnings: [] 
    });
  });

  socket.on('injectFailure', (type: string) => {
    simulator.injectFailure(type);
  });

  socket.on('removeFailure', (type: string) => {
    simulator.removeFailure(type);
  });

  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`);
  });
});

const PORT = parseInt(process.env.PORT || '3001', 10);
const HOST = '0.0.0.0'; // Listen on all interfaces for Cloud Run

server.listen(PORT, HOST, () => {
  console.log(` Satellite Simulation Backend running on ${HOST}:${PORT}`);
  console.log(` Health check: http://${HOST}:${PORT}/health`);
  
  // Start the simulation
  simulator.start();
}); 