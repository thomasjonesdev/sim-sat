import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { EnhancedTLEItem } from '../types.js';

// Mock data
const mockSatelliteDatabase = {
  satellites: [
    {
      id: 'iss',
      name: 'ISS (ZARYA)',
      tle: 'ISS (ZARYA)\n1 25544U 98067A   23001.00000000  .00002182  00000-0  40768-4 0  9991\n2 25544  51.6461 339.7939 0001220  92.8340  67.3061 15.49312896368473',
      color: '#00ff00',
      noradId: 25544,
      epoch: 1753428204450,
      isActive: true,
      isDefault: true,
      lastUpdated: 1753428204450,
      source: 'default' as const,
      category: 'stations',
      description: 'International Space Station'
    }
  ],
  metadata: {
    lastUpdated: 1753428204450,
    totalCount: 1,
    activeCount: 1,
    categories: ['stations'],
    countries: ['US'],
    buildTimestamp: '2025-07-25T07:23:24.450Z',
    sources: {
      satcat: 'https://celestrak.org/pub/satcat.txt',
      tle: 'https://celestrak.org/NORAD/elements/stations.txt'
    }
  }
};

describe('satellite-database-loader', () => {
  let originalWindow: any;
  let originalFetch: any;

  beforeEach(() => {
    // Clear all mocks and reset modules
    vi.clearAllMocks();
    vi.resetModules();
    
    // Store original values
    originalWindow = (global as any).window;
    originalFetch = (global as any).fetch;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    
    // Restore original environment
    if (originalWindow !== undefined) {
      (global as any).window = originalWindow;
    } else {
      delete (global as any).window;
    }
    if (originalFetch !== undefined) {
      (global as any).fetch = originalFetch;
    } else {
      delete (global as any).fetch;
    }
  });

  describe('loadSatelliteDatabase', () => {
    it('should load database in browser environment', async () => {
      // Set up browser environment
      (global as any).window = {};
      (global as any).fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: vi.fn().mockResolvedValue(mockSatelliteDatabase)
      });

      // Import fresh module
      const { loadSatelliteDatabase } = await import('./satellite-database-loader.js');
      const result = await loadSatelliteDatabase();

      expect(result).toEqual(mockSatelliteDatabase);
      expect(global.fetch).toHaveBeenCalledWith('/satellite-database.json');
    });

    it('should return cached database on subsequent calls', async () => {
      // Set up browser environment
      (global as any).window = {};
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: vi.fn().mockResolvedValue(mockSatelliteDatabase)
      });
      (global as any).fetch = fetchMock;

      // Import fresh module
      const { loadSatelliteDatabase } = await import('./satellite-database-loader.js');
      
      // First call
      const result1 = await loadSatelliteDatabase();
      // Second call
      const result2 = await loadSatelliteDatabase();

      expect(result1).toEqual(result2);
      expect(fetchMock).toHaveBeenCalledTimes(1); // Should only fetch once
    });

    it('should load database in Node.js environment', async () => {
      // Set up Node.js environment (no window)
      delete (global as any).window;

      // Mock modules with vi.doMock
      const mockReadFile = vi.fn().mockResolvedValue(JSON.stringify(mockSatelliteDatabase));
      
      vi.doMock('fs/promises', () => ({
        readFile: mockReadFile
      }));

      vi.doMock('path', () => ({
        resolve: vi.fn().mockReturnValue('/mock/path/satellite-database.json'),
        dirname: vi.fn().mockReturnValue('/mock/path')
      }));

      vi.doMock('url', () => ({
        fileURLToPath: vi.fn().mockReturnValue('/mock/current/dir/satellite-database-loader.js')
      }));

      // Import fresh module with unique timestamp to avoid cache
      const { loadSatelliteDatabase } = await import('./satellite-database-loader.js?t=' + Date.now());
      const result = await loadSatelliteDatabase();

      expect(result).toEqual(mockSatelliteDatabase);
      expect(mockReadFile).toHaveBeenCalledWith('/mock/path/satellite-database.json', 'utf-8');
    });

    it('should handle file system errors in Node.js environment', async () => {
      // Set up Node.js environment (no window)
      delete (global as any).window;

      const mockReadFile = vi.fn().mockRejectedValue(new Error('File not found'));
      
      vi.doMock('fs/promises', () => ({
        readFile: mockReadFile
      }));

      vi.doMock('path', () => ({
        resolve: vi.fn().mockReturnValue('/mock/path/satellite-database.json'),
        dirname: vi.fn().mockReturnValue('/mock/path')
      }));

      vi.doMock('url', () => ({
        fileURLToPath: vi.fn().mockReturnValue('/mock/current/dir/satellite-database-loader.js')
      }));

      const { loadSatelliteDatabase } = await import('./satellite-database-loader.js?t=' + Date.now());

      await expect(loadSatelliteDatabase()).rejects.toThrow('Satellite database not found. Please run "pnpm run build:data" to generate the database.');
    });
  });

  describe('getSatelliteDatabase', () => {
    it('should return null when no database is loaded', async () => {
      // Import fresh module with no prior state
      const { getSatelliteDatabase } = await import('./satellite-database-loader.js?t=' + Date.now());
      const result = getSatelliteDatabase();
      expect(result).toBeNull();
    });

    it('should return the loaded database', async () => {
      // Set up browser environment
      (global as any).window = {};
      (global as any).fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: vi.fn().mockResolvedValue(mockSatelliteDatabase)
      });

      // Import fresh module
      const { loadSatelliteDatabase, getSatelliteDatabase } = await import('./satellite-database-loader.js?t=' + Date.now());
      
      await loadSatelliteDatabase();
      const result = getSatelliteDatabase();

      expect(result).toEqual(mockSatelliteDatabase);
    });
  });

  describe('convertToTLEItems', () => {
    it('should convert satellites to TLE items with required fields', async () => {
      const { convertToTLEItems } = await import('./satellite-database-loader.js');
      
      const inputSatellites: EnhancedTLEItem[] = [
        {
          id: 'test-1',
          name: 'Test Satellite 1',
          tle: 'TEST TLE',
          color: '#ff0000',
          noradId: 12345,
          epoch: Date.now(),
          isActive: true,
          isDefault: true,
          lastUpdated: Date.now(),
          source: 'manual',
          category: 'test'
        },
        {
          id: 'test-2',
          name: 'Test Satellite 2',
          tle: 'TEST TLE 2',
          color: '#00ff00',
          noradId: 54321,
          epoch: Date.now(),
          isActive: true,
          isDefault: false,
          lastUpdated: Date.now(),
          source: 'celestrak',
          category: 'test'
        }
      ];

      const result = convertToTLEItems(inputSatellites);

      expect(result).toHaveLength(2);
      expect(result[0]).toEqual({
        ...inputSatellites[0],
        isActive: false,
        isDefault: false
      });
      expect(result[1]).toEqual({
        ...inputSatellites[1],
        isActive: false,
        isDefault: false
      });
    });

    it('should handle empty array', async () => {
      const { convertToTLEItems } = await import('./satellite-database-loader.js');
      const result = convertToTLEItems([]);
      expect(result).toEqual([]);
    });

    it('should preserve all original properties while overriding specific fields', async () => {
      const { convertToTLEItems } = await import('./satellite-database-loader.js');
      
      const satelliteWithExtraProps: EnhancedTLEItem = {
        id: 'test',
        name: 'Test Satellite',
        tle: 'TEST TLE',
        color: '#ff0000',
        noradId: 12345,
        epoch: Date.now(),
        isActive: true,
        isDefault: true,
        lastUpdated: Date.now(),
        source: 'manual',
        category: 'test',
        description: 'Test description',
        intlDes: '1998-067A',
        launchDate: '1998-11-20',
        country: 'US',
        period: 92.68,
        inclination: 51.64
      } as any;

      const result = convertToTLEItems([satelliteWithExtraProps]);

      expect(result[0]).toEqual({
        ...satelliteWithExtraProps,
        isActive: false,
        isDefault: false
      });
      expect(result[0].description).toBe('Test description');
      expect(result[0].intlDes).toBe('1998-067A');
      expect(result[0].period).toBe(92.68);
    });
  });
}); 