import { vi } from 'vitest';

// Mock shared module
vi.mock('@sim-sat/shared', async () => {
  const actual = await vi.importActual('@sim-sat/shared');
  return {
    ...actual,
    loadSatelliteDatabase: vi.fn().mockResolvedValue({
      satellites: [
        {
          id: 'iss-zarya',
          name: 'ISS (ZARYA)',
          tle: '1 25544U 98067A   08264.51782528 -.00002182  00000-0 -11606-4 0  2927\n2 25544  51.6416 247.4627 0006703 130.5360 325.0288 15.72125391563537',
          color: '#ff6b6b',
          noradId: 25544,
          epoch: Date.now() - 24 * 60 * 60 * 1000,
          source: 'celestrak',
          category: 'stations',
          description: 'International Space Station'
        },
        {
          id: 'noaa-18',
          name: 'NOAA-18',
          tle: '1 28654U 05018A   08264.51782528 -.00002182  00000-0 -11606-4 0  2927\n2 28654  98.7444 247.4627 0006703 130.5360 325.0288 14.12125391563537',
          color: '#4ecdc4',
          noradId: 28654,
          epoch: Date.now() - 24 * 60 * 60 * 1000,
          source: 'celestrak',
          category: 'weather',
          description: 'NOAA Weather Satellite'
        }
      ]
    }),
    convertToTLEItems: vi.fn().mockImplementation((satellites) => satellites),
    TLE_DATA: {
      'ISS (ZARYA)': {
        tle: '1 25544U 98067A   08264.51782528 -.00002182  00000-0 -11606-4 0  2927\n2 25544  51.6416 247.4627 0006703 130.5360 325.0288 15.72125391563537',
        color: '#ff6b6b'
      },
      'NOAA-18': {
        tle: '1 28654U 05018A   08264.51782528 -.00002182  00000-0 -11606-4 0  2927\n2 28654  98.7444 247.4627 0006703 130.5360 325.0288 14.12125391563537',
        color: '#4ecdc4'
      }
    }
  };
});

// Mock tle.js library with comprehensive functions
vi.mock('tle.js', () => ({
  getLatLngObj: vi.fn((tle: string, timestamp?: number) => ({
    lat: 45.0 + Math.sin((timestamp || Date.now()) / 100000) * 10,
    lng: -90.0 + Math.cos((timestamp || Date.now()) / 100000) * 10
  })),
  getSatelliteInfo: vi.fn((tle: string, timestamp?: number) => ({
    height: 400 + Math.sin((timestamp || Date.now()) / 50000) * 50, // 400km ± 50km
    velocity: 7.66 // km/s
  })),
  getInclination: vi.fn(() => 51.6),
  getRightAscension: vi.fn(() => 25.0),
  getEccentricity: vi.fn(() => 0.0001),
  getPerigee: vi.fn(() => 45.0),
  getMeanAnomaly: vi.fn(() => 180.0),
  getMeanMotion: vi.fn(() => 15.5),
  getEpochTimestamp: vi.fn(() => Date.now() - 24 * 60 * 60 * 1000), // 1 day ago
  isValidTLE: vi.fn((tle: string) => {
    const lines = tle.split('\n');
    return lines.length >= 3 && lines[1].startsWith('1 ') && lines[2].startsWith('2 ');
  })
}));

// Note: TLEUpdater is not mocked globally to allow tleUpdater.test.ts to test the real implementation
// Individual test files that need TLEUpdater mocked should do so themselves

// Mock fetch API for TLE updates
Object.defineProperty(global, 'fetch', {
  value: vi.fn().mockImplementation((url: string) => {
    if (url.includes('celestrak.org')) {
      return Promise.resolve({
        ok: true,
        status: 200,
        json: vi.fn().mockResolvedValue([{
          OBJECT_NAME: 'ISS (ZARYA)',
          TLE_LINE1: '1 25544U 98067A   08264.51782528 -.00002182  00000-0 -11606-4 0  2927',
          TLE_LINE2: '2 25544  51.6416 247.4627 0006703 130.5360 325.0288 15.72125391563537',
          NORAD_CAT_ID: 25544
        }]),
        text: vi.fn().mockResolvedValue('ISS (ZARYA)\n1 25544U 98067A   08264.51782528 -.00002182  00000-0 -11606-4 0  2927\n2 25544  51.6416 247.4627 0006703 130.5360 325.0288 15.72125391563537')
      });
    }
    return Promise.reject(new Error('Fetch not mocked for this URL'));
  }),
  writable: true
});

// Mock performance API
Object.defineProperty(global, 'performance', {
  value: {
    now: vi.fn(() => Date.now())
  },
  writable: true
});

// Mock AbortController for fetch timeouts
Object.defineProperty(global, 'AbortController', {
  value: vi.fn().mockImplementation(() => ({
    signal: { aborted: false },
    abort: vi.fn()
  })),
  writable: true
});

// Setup global test utilities
(global as any).mockSocketIO = () => ({
  on: vi.fn(),
  emit: vi.fn(),
  close: vi.fn(),
  connected: false,
  id: 'test-socket-id',
});

// Mock Socket for client connections
(global as any).mockSocket = () => ({
  on: vi.fn(),
  emit: vi.fn(),
  close: vi.fn(),
  disconnect: vi.fn(),
  connected: true,
  id: 'test-client-socket-id'
});

// Environment variable defaults for testing
process.env.NODE_ENV = 'test';
process.env.PORT = '3001';
process.env.FRONTEND_URL = 'http://localhost:3000';

// Mock console methods to reduce test noise while keeping error logging
const originalConsoleLog = console.log;
const originalConsoleWarn = console.warn;

console.log = vi.fn();
console.warn = vi.fn();

// Keep console.error for debugging
console.error = vi.fn((...args) => {
  if (process.env.DEBUG_TESTS) {
    originalConsoleLog('[TEST ERROR]', ...args);
  }
});

// Mock timers
vi.mock('node:timers', () => ({
  setInterval: vi.fn((fn, delay) => {
    const id = Math.random();
    return id;
  }),
  clearInterval: vi.fn(),
  setTimeout: vi.fn((fn, delay) => {
    const id = Math.random();
    return id;
  }),
  clearTimeout: vi.fn()
}));

// Global test helpers
(global as any).waitFor = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

(global as any).createMockTLEItem = (overrides = {}) => ({
  id: 'test-satellite',
  name: 'TEST SATELLITE',
  tle: '1 25544U 98067A   08264.51782528 -.00002182  00000-0 -11606-4 0  2927\n2 25544  51.6416 247.4627 0006703 130.5360 325.0288 15.72125391563537',
  color: '#ffffff',
  noradId: 25544,
  epoch: Date.now(),
  isActive: false,
  isDefault: false,
  lastUpdated: Date.now(),
  source: 'test',
  category: 'other',
  description: 'Test satellite',
  ...overrides
}); 