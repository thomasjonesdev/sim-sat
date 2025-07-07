import '@testing-library/jest-dom';
import { expect, vi } from 'vitest';

// Mock WebGL and Three.js related APIs that don't exist in jsdom
Object.defineProperty(window, 'WebGLRenderingContext', {
  value: vi.fn(() => ({})),
  writable: true,
});

Object.defineProperty(window, 'WebGL2RenderingContext', {
  value: vi.fn(() => ({})),
  writable: true,
});

// Mock ResizeObserver
global.ResizeObserver = vi.fn().mockImplementation(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
}));

// Mock canvas.getContext
HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue({
  fillRect: vi.fn(),
  clearRect: vi.fn(),
  getImageData: vi.fn(() => ({ data: new Array(4) })),
  putImageData: vi.fn(),
  createImageData: vi.fn(() => ({ data: new Array(4) })),
  setTransform: vi.fn(),
  drawImage: vi.fn(),
  save: vi.fn(),
  fillText: vi.fn(),
  restore: vi.fn(),
  beginPath: vi.fn(),
  moveTo: vi.fn(),
  lineTo: vi.fn(),
  closePath: vi.fn(),
  stroke: vi.fn(),
  translate: vi.fn(),
  scale: vi.fn(),
  rotate: vi.fn(),
  arc: vi.fn(),
  fill: vi.fn(),
  measureText: vi.fn(() => ({ width: 0 })),
  transform: vi.fn(),
  rect: vi.fn(),
  clip: vi.fn(),
});

// Mock Socket.IO client
vi.mock('socket.io-client', () => ({
  io: vi.fn(() => {
    const eventHandlers = new Map();
    
    const mockSocket = {
      on: vi.fn((event, callback) => {
        eventHandlers.set(event, callback);
        
        // Immediately trigger connect and then data events to bypass loading screen
        if (event === 'connect') {
          callback();
        }
        
        // Immediately trigger telemetry data when handler is registered
        if (event === 'telemetryUpdate') {
          // Use a microtask to ensure the handler is stored first
          Promise.resolve().then(() => {
            callback({
              satellites: [{
                name: 'ISS (ZARYA)',
                position: { lat: 0, lng: 0, alt: 0.1 },
                velocity: { x: 0, y: 0, z: 0, magnitude: 0 },
                telemetry: { 
                  attitude: { roll: 0, pitch: 0, yaw: 0, rate: 0 },
                  power: { battery: 100, solar: 500, voltage: 28, draw: 200 },
                  thermal: { core: 20, solar: 30, battery: 25 },
                  communications: { signal: 95, dataRate: 1000000, packetLoss: 0.1 }
                },
                orbitalParameters: {
                  inclination: 51.64,
                  rightAscension: 25.0,
                  eccentricity: 0.0001,
                  perigee: 45.0,
                  meanAnomaly: 180.0,
                  meanMotion: 15.5,
                  epoch: Date.now() - 24 * 60 * 60 * 1000
                },
                active: true,
                visible: true,
                color: '#00ff00'
              }],
              simulationTime: new Date(),
              sunPosition: { lat: 0, lng: 0, declination: 0, rightAscension: 0 }
            });
          });
        }
        
        // Immediately trigger simulation state when handler is registered
        if (event === 'simulationState') {
          Promise.resolve().then(() => {
            callback({
              config: {
                timeScale: 1,
                updateRate: 30,
                isRunning: false,
                selectedSatellite: null,
                showPaths: false,
                isFollowing: false,
                orbitalPathOrbits: 1,
                orbitalPathResolution: 2
              },
              failures: [],
              telemetryCounter: 0
            });
          });
        }
        
        // Immediately trigger orbital paths when handler is registered
        if (event === 'orbitalPathsUpdate') {
          Promise.resolve().then(() => {
            callback({
              orbitalPaths: []
            });
          });
        }
        
        // Immediately trigger frequency update when handler is registered
        if (event === 'frequencyUpdate') {
          Promise.resolve().then(() => {
            callback({
              actualFreq: 30,
              dataPoints: 100,
              simTime: new Date().toISOString()
            });
          });
        }
      }),
      off: vi.fn(),
      emit: vi.fn(),
      close: vi.fn(),
      disconnect: vi.fn(),
      connect: vi.fn(),
      connected: true,
      id: 'test-socket-id',
      
      // Helper method to trigger events manually in tests
      triggerEvent: (event, data) => {
        const handler = eventHandlers.get(event);
        if (handler) {
          handler(data);
        }
      }
    };
    
    return mockSocket;
  }),
  Socket: vi.fn()
}));

// Mock globe.gl
vi.mock('react-globe.gl', () => ({
  default: vi.fn(() => null),
}));

// Mock satellite.js
vi.mock('satellite.js', () => ({
  propagate: vi.fn(),
  gstime: vi.fn(),
  eciToGeodetic: vi.fn(),
  sgp4: vi.fn(),
  twoline2satrec: vi.fn(),
}));

// Extend expect with custom matchers
expect.extend({
  toBeInTheDocument: expect.any(Function),
  toHaveClass: expect.any(Function),
  toHaveAttribute: expect.any(Function),
  toBeVisible: expect.any(Function),
  toBeDisabled: expect.any(Function),
  toBeEnabled: expect.any(Function),
  toHaveValue: expect.any(Function),
  toHaveTextContent: expect.any(Function),
}); 