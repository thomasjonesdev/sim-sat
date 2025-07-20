import { vi } from 'vitest';

// Mock tle.js library
vi.mock('tle.js', () => ({
  getLatLngObj: vi.fn((tle: string, timestamp: number) => ({
    lat: 45.0 + Math.sin(timestamp / 100000) * 10,
    lng: -90.0 + Math.cos(timestamp / 100000) * 10
  })),
  getSatelliteInfo: vi.fn((tle: string, timestamp: number) => ({
    height: 400 + Math.sin(timestamp / 50000) * 50 // 400km ± 50km
  })),
  getInclination: vi.fn(() => 51.6),
  getRightAscension: vi.fn(() => 25.0),
  getEccentricity: vi.fn(() => 0.0001),
  getPerigee: vi.fn(() => 45.0),
  getMeanAnomaly: vi.fn(() => 180.0),
  getMeanMotion: vi.fn(() => 15.5),
  getEpochTimestamp: vi.fn(() => Date.now() - 24 * 60 * 60 * 1000) // 1 day ago
}));

// Mock TLEUpdater class
vi.mock('../tleUpdater', () => ({
  TLEUpdater: vi.fn(() => ({
    startAutoUpdates: vi.fn(),
    stopAutoUpdates: vi.fn(),
    checkTLEAges: vi.fn(() => ({
      satellites: [
        { name: 'ISS (ZARYA)', ageInDays: 1 },
        { name: 'STARLINK-1007', ageInDays: 2 },
        { name: 'COSMOS-2543', ageInDays: 3 }
      ]
    })),
    getTLEAge: vi.fn((satelliteName: string) => {
      // Return a realistic age in days
      return satelliteName === 'INVALID_SATELLITE' ? null : 1;
    }),
    updateTLEs: vi.fn(async () => ({
      success: true,
      message: 'TLE data updated successfully',
      updated: 5
    })),
    updateAllTLEs: vi.fn().mockResolvedValue(true)
  }))
}));

// Mock performance API for environments that don't have it
Object.defineProperty(global, 'performance', {
  value: {
    now: vi.fn(() => Date.now())
  },
  writable: true
});

// Mock fetch API
Object.defineProperty(global, 'fetch', {
  value: vi.fn().mockResolvedValue({
    ok: true,
    json: vi.fn().mockResolvedValue([]),
    text: vi.fn().mockResolvedValue('')
  }),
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

// Environment variable defaults for testing
process.env.NODE_ENV = 'test';
process.env.PORT = '3001'; 