import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { TLEManager, TLEItem, TLEValidationResult } from './TLEManager.js';

// Mock the shared module
vi.mock('@sim-sat/shared', () => ({
  loadSatelliteDatabase: vi.fn(),
  convertToTLEItems: vi.fn(),
  TLE_DATA: {
    'ISS (ZARYA)': {
      tle: `ISS (ZARYA)
1 25544U 98067A   23001.00000000  .00002182  00000-0  40768-4 0  9991
2 25544  51.6461 339.7939 0001220  92.8340  67.3061 15.49312896368473`,
      color: '#ff4757'
    },
    'NOAA-18': {
      tle: `NOAA 18
1 28654U 05018A   24180.83416667  .00000456  00000-0  26969-4 0  9992
2 28654  99.0983  71.0515 0013718 149.8084 210.4300 14.12345678900001`,
      color: '#0097e6'
    }
  }
}));

const mockValidTLE = `ISS (ZARYA)
1 25544U 98067A   23001.00000000  .00002182  00000-0  40768-4 0  9991
2 25544  51.6461 339.7939 0001220  92.8340  67.3061 15.49312896368473`;

const mockInvalidTLE = `Invalid TLE
1 25544U 98067A   23001.00000000  .00002182  00000-0  40768-4 0  999
2 25544  51.6461 339.7939 0001220  92.8340  67.3061 15.49312896368473`;

describe('TLEManager', () => {
  let tleManager: TLEManager;
  let consoleLogSpy: any;
  let consoleErrorSpy: any;
  let consoleWarnSpy: any;

  beforeEach(async () => {
    vi.clearAllMocks();
    
    // Spy on console methods
    consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    
    tleManager = new TLEManager();
  });

  afterEach(() => {
    consoleLogSpy.mockRestore();
    consoleErrorSpy.mockRestore();
    consoleWarnSpy.mockRestore();
  });

  describe('Initialization', () => {
    it('should initialize successfully with satellite database', async () => {
      const { loadSatelliteDatabase, convertToTLEItems } = await import('@sim-sat/shared');
      
      const mockDatabase = {
        satellites: [{
          id: 'iss',
          name: 'ISS (ZARYA)',
          tle: mockValidTLE,
          color: '#ff4757',
          noradId: 25544,
          epoch: Date.now(),
          lastUpdated: Date.now(),
          source: 'celestrak',
          category: 'stations',
          description: 'International Space Station'
        }]
      };
      
      (loadSatelliteDatabase as any).mockResolvedValue(mockDatabase);
      (convertToTLEItems as any).mockReturnValue(mockDatabase.satellites);

      await tleManager.initialize();

      expect(tleManager.getTLEItems()).toHaveLength(1);
      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('TLE Manager loaded 1 satellites from database')
      );
    });

    it('should fallback to default TLE_DATA when database loading fails', async () => {
      const { loadSatelliteDatabase } = await import('@sim-sat/shared');
      (loadSatelliteDatabase as any).mockRejectedValue(new Error('Database not found'));

      await tleManager.initialize();

      expect(tleManager.getTLEItems()).toHaveLength(2); // ISS and NOAA-18 from mock TLE_DATA
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        expect.stringContaining('Failed to load satellite database, falling back to default TLE_DATA:'),
        expect.any(Error)
      );
    });

         it('should initialize default active satellites when none are active', async () => {
       const { loadSatelliteDatabase, convertToTLEItems } = await import('@sim-sat/shared');
       
       const mockDatabase = {
         satellites: [
           {
             id: 'iss',
             name: 'ISS (ZARYA)',
             tle: mockValidTLE,
             color: '#ff4757',
             noradId: 25544,
             epoch: Date.now(),
             lastUpdated: Date.now(),
             source: 'celestrak',
             category: 'stations',
             description: 'International Space Station'
           },
           {
             id: 'noaa',
             name: 'NOAA-18',
             tle: mockValidTLE.replace('25544', '28654'),
             color: '#0097e6',
             noradId: 28654,
             epoch: Date.now(),
             lastUpdated: Date.now(),
             source: 'celestrak',
             category: 'weather',
             description: 'Weather satellite'
           }
         ]
       };
       
       (loadSatelliteDatabase as any).mockResolvedValue(mockDatabase);
       (convertToTLEItems as any).mockReturnValue(mockDatabase.satellites);

       await tleManager.initialize();

       const activeTLEs = tleManager.getActiveTLEItems();
       expect(activeTLEs).toHaveLength(2); // ISS and NOAA-18 match default names list
     });
  });

  describe('TLE Creation', () => {
    beforeEach(async () => {
      const { loadSatelliteDatabase } = await import('@sim-sat/shared');
      (loadSatelliteDatabase as any).mockRejectedValue(new Error('Use default data'));
      await tleManager.initialize();
    });

    it('should create a new TLE successfully', () => {
      const newTLE = {
        name: 'TEST SATELLITE',
        tle: mockValidTLE.replace('ISS (ZARYA)', 'TEST SATELLITE'),
        color: '#00ff00',
        source: 'manual',
        category: 'test',
        description: 'Test satellite'
      };

      const result = tleManager.createTLE(newTLE);

      expect(result.success).toBe(true);
      expect(tleManager.getTLEByName('TEST SATELLITE')).toBeDefined();
      expect(consoleLogSpy).toHaveBeenCalledWith('TLE created: TEST SATELLITE');
    });

    it('should fail to create TLE with invalid format', () => {
      const newTLE = {
        name: 'INVALID SATELLITE',
        tle: 'Invalid TLE format',
        source: 'manual'
      };

      const result = tleManager.createTLE(newTLE);

      expect(result.success).toBe(false);
      expect(result.errors).toContain('TLE must contain at least 2 lines');
    });

    it('should fail to create TLE that already exists', () => {
      const duplicateTLE = {
        name: 'ISS (ZARYA)',
        tle: mockValidTLE,
        source: 'manual'
      };

      const result = tleManager.createTLE(duplicateTLE);

      expect(result.success).toBe(false);
      expect(result.errors).toContain('TLE with this name already exists');
    });

    it('should handle creation errors gracefully', () => {
      // Mock a scenario that would throw an error
      const originalValidate = tleManager.validateTLE;
      tleManager.validateTLE = vi.fn().mockImplementation(() => {
        throw new Error('Validation error');
      });

      const newTLE = {
        name: 'ERROR SATELLITE',
        tle: mockValidTLE,
        source: 'manual'
      };

      const result = tleManager.createTLE(newTLE);

      expect(result.success).toBe(false);
      expect(result.errors).toContain('Validation error');
      expect(consoleErrorSpy).toHaveBeenCalledWith('TLE creation error:', expect.any(Error));

      // Restore original method
      tleManager.validateTLE = originalValidate;
    });
  });

  describe('TLE Updates', () => {
    beforeEach(async () => {
      const { loadSatelliteDatabase } = await import('@sim-sat/shared');
      (loadSatelliteDatabase as any).mockRejectedValue(new Error('Use default data'));
      await tleManager.initialize();
    });

    it('should update existing TLE successfully', () => {
      const issItem = tleManager.getTLEByName('ISS (ZARYA)');
      expect(issItem).toBeDefined();

      const updateData = {
        id: issItem!.id,
        description: 'Updated ISS description',
        color: '#00ff00'
      };

      const result = tleManager.updateTLE(updateData);

      expect(result.success).toBe(true);
      const updatedItem = tleManager.getTLEById(issItem!.id);
      expect(updatedItem?.description).toBe('Updated ISS description');
      expect(updatedItem?.color).toBe('#00ff00');
      expect(consoleLogSpy).toHaveBeenCalledWith('TLE updated: ISS (ZARYA)');
    });

    it('should update TLE data and recalculate epoch', () => {
      const issItem = tleManager.getTLEByName('ISS (ZARYA)');
      expect(issItem).toBeDefined();

      const newTLEData = mockValidTLE.replace('23001.00000000', '23002.00000000');
      const updateData = {
        id: issItem!.id,
        tle: newTLEData
      };

      const result = tleManager.updateTLE(updateData);

      expect(result.success).toBe(true);
      const updatedItem = tleManager.getTLEById(issItem!.id);
      expect(updatedItem?.tle).toBe(newTLEData);
    });

    it('should fail to update non-existent TLE', () => {
      const updateData = {
        id: 'non-existent-id',
        description: 'This should fail'
      };

      const result = tleManager.updateTLE(updateData);

      expect(result.success).toBe(false);
      expect(result.errors).toContain('TLE not found');
    });

    it('should fail to update with invalid TLE data', () => {
      const issItem = tleManager.getTLEByName('ISS (ZARYA)');
      expect(issItem).toBeDefined();

      const updateData = {
        id: issItem!.id,
        tle: 'Invalid TLE format'
      };

      const result = tleManager.updateTLE(updateData);

      expect(result.success).toBe(false);
      expect(result.errors).toContain('TLE must contain at least 2 lines');
    });

         it('should handle update errors gracefully', () => {
       const issItem = tleManager.getTLEByName('ISS (ZARYA)');
       expect(issItem).toBeDefined();

       // Mock validation to return invalid result instead of throwing
       const originalValidate = tleManager.validateTLE;
       tleManager.validateTLE = vi.fn().mockReturnValue({
         isValid: false,
         errors: ['Mocked validation error'],
         warnings: []
       });

       // Use different TLE data to trigger validation
       const newTLEData = mockValidTLE.replace('23001.00000000', '23002.00000000');
       const updateData = {
         id: issItem!.id,
         tle: newTLEData
       };

       const result = tleManager.updateTLE(updateData);

       expect(result.success).toBe(false);
       expect(result.errors).toContain('Mocked validation error');

       // Restore original method
       tleManager.validateTLE = originalValidate;
     });
  });

  describe('TLE Deletion', () => {
    beforeEach(async () => {
      const { loadSatelliteDatabase } = await import('@sim-sat/shared');
      (loadSatelliteDatabase as any).mockRejectedValue(new Error('Use default data'));
      await tleManager.initialize();
    });

    it('should not delete default TLEs', () => {
      const issItem = tleManager.getTLEByName('ISS (ZARYA)');
      expect(issItem).toBeDefined();

      tleManager.deleteTLE(issItem!.id);

      expect(tleManager.getTLEById(issItem!.id)).toBeDefined();
      expect(consoleWarnSpy).toHaveBeenCalledWith(`Cannot delete default TLE: ${issItem!.name}`);
    });

    it('should delete non-default TLEs', () => {
      // First create a non-default TLE
      const newTLE = {
        name: 'TEST SATELLITE',
        tle: mockValidTLE.replace('ISS (ZARYA)', 'TEST SATELLITE'),
        source: 'manual'
      };
      tleManager.createTLE(newTLE);

      const testItem = tleManager.getTLEByName('TEST SATELLITE');
      expect(testItem).toBeDefined();

      tleManager.deleteTLE(testItem!.id);

      expect(tleManager.getTLEById(testItem!.id)).toBeUndefined();
      expect(consoleLogSpy).toHaveBeenCalledWith('TLE deleted: TEST SATELLITE');
    });

    it('should handle deletion of non-existent TLE', () => {
      tleManager.deleteTLE('non-existent-id');

      expect(consoleWarnSpy).toHaveBeenCalledWith('TLE not found for deletion: non-existent-id');
    });
  });

  describe('TLE Activation', () => {
    beforeEach(async () => {
      const { loadSatelliteDatabase } = await import('@sim-sat/shared');
      (loadSatelliteDatabase as any).mockRejectedValue(new Error('Use default data'));
      await tleManager.initialize();
    });

    it('should activate TLE', () => {
      const noaaItem = tleManager.getTLEByName('NOAA-18');
      expect(noaaItem).toBeDefined();

      tleManager.toggleTLEActive(noaaItem!.id, true);

      const activeTLEs = tleManager.getActiveTLEItems();
      expect(activeTLEs).toContain(noaaItem!.id);
      expect(consoleLogSpy).toHaveBeenCalledWith('TLE activated: NOAA-18');
    });

    it('should deactivate TLE', () => {
      const issItem = tleManager.getTLEByName('ISS (ZARYA)');
      expect(issItem).toBeDefined();

      tleManager.toggleTLEActive(issItem!.id, false);

      const activeTLEs = tleManager.getActiveTLEItems();
      expect(activeTLEs).not.toContain(issItem!.id);
      expect(consoleLogSpy).toHaveBeenCalledWith('TLE deactivated: ISS (ZARYA)');
    });

    it('should handle toggle of non-existent TLE', () => {
      tleManager.toggleTLEActive('non-existent-id', true);

      expect(consoleWarnSpy).toHaveBeenCalledWith('TLE not found for toggle: non-existent-id');
    });
  });

  describe('TLE Validation', () => {
    it('should validate correct TLE format', () => {
      const result = tleManager.validateTLE(mockValidTLE);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
      expect(result.parsed).toBeDefined();
      expect(result.parsed?.satelliteName).toBe('ISS (ZARYA)');
      expect(result.parsed?.noradId).toBe(25544);
    });

    it('should reject TLE with insufficient lines', () => {
      const result = tleManager.validateTLE('Single line TLE');

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('TLE must contain at least 2 lines');
    });

    it('should reject TLE without proper line format', () => {
      const invalidTLE = `ISS (ZARYA)
Line without proper format
Another invalid line`;

      const result = tleManager.validateTLE(invalidTLE);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('TLE must contain valid Line 1 and Line 2');
    });

    it('should reject TLE with incorrect line length', () => {
      const shortTLE = `ISS (ZARYA)
1 25544U 98067A   23001.00000000  .00002182  00000-0  40768-4 0  999
2 25544  51.6461 339.7939 0001220  92.8340  67.3061 15.493128963684`;

      const result = tleManager.validateTLE(shortTLE);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('TLE lines must be exactly 69 characters long');
    });

    it('should handle validation errors gracefully', () => {
      // Create a TLE that will cause parsing errors
      const errorTLE = `ISS (ZARYA)
1 XXXXX 98067A   23001.00000000  .00002182  00000-0  40768-4 0  9991
2 25544  51.6461 339.7939 0001220  92.8340  67.3061 15.49312896368473`;

      const result = tleManager.validateTLE(errorTLE);

      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

         it('should extract correct orbital parameters', () => {
       const result = tleManager.validateTLE(mockValidTLE);

       expect(result.isValid).toBe(true);
       expect(result.parsed?.inclination).toBeCloseTo(51.6461, 4);
       expect(result.parsed?.eccentricity).toBeCloseTo(0.0001220, 6);
       expect(result.parsed?.meanMotion).toBeCloseTo(15.493, 3); // Test approximate value to handle parsing precision
     });
  });

  describe('TLE Synchronization', () => {
    beforeEach(async () => {
      const { loadSatelliteDatabase } = await import('@sim-sat/shared');
      (loadSatelliteDatabase as any).mockRejectedValue(new Error('Use default data'));
      await tleManager.initialize();
    });

    it('should sync active TLEs correctly', () => {
      const allTLEs = tleManager.getTLEItems();
      const issItem = allTLEs.find(item => item.name === 'ISS (ZARYA)');
      const noaaItem = allTLEs.find(item => item.name === 'NOAA-18');

      expect(issItem && noaaItem).toBeTruthy();

      const activeIds = [issItem!.id, noaaItem!.id];
      tleManager.syncActiveTLEs(activeIds);

      const activeTLEs = tleManager.getActiveTLEItems();
      expect(activeTLEs).toHaveLength(2);
      expect(activeTLEs).toContain(issItem!.id);
      expect(activeTLEs).toContain(noaaItem!.id);
      expect(consoleLogSpy).toHaveBeenCalledWith('TLE sync completed: 2 active items');
    });

    it('should deactivate items not in sync list', () => {
      const allTLEs = tleManager.getTLEItems();
      const issItem = allTLEs.find(item => item.name === 'ISS (ZARYA)');

      // Sync with only ISS
      tleManager.syncActiveTLEs([issItem!.id]);

      const activeTLEs = tleManager.getActiveTLEItems();
      expect(activeTLEs).toHaveLength(1);
      expect(activeTLEs).toContain(issItem!.id);

      // Check that other items are marked as inactive
      const noaaItem = tleManager.getTLEByName('NOAA-18');
      expect(noaaItem?.isActive).toBe(false);
    });

    it('should handle sync with non-existent IDs', () => {
      const allTLEs = tleManager.getTLEItems();
      const issItem = allTLEs.find(item => item.name === 'ISS (ZARYA)');

      const activeIds = [issItem!.id, 'non-existent-id'];
      tleManager.syncActiveTLEs(activeIds);

      const activeTLEs = tleManager.getActiveTLEItems();
      expect(activeTLEs).toHaveLength(1);
      expect(activeTLEs).toContain(issItem!.id);
    });
  });

  describe('Data Retrieval Methods', () => {
    beforeEach(async () => {
      const { loadSatelliteDatabase } = await import('@sim-sat/shared');
      (loadSatelliteDatabase as any).mockRejectedValue(new Error('Use default data'));
      await tleManager.initialize();
    });

    it('should get all TLE items', () => {
      const allTLEs = tleManager.getTLEItems();
      
      expect(allTLEs).toHaveLength(2);
      expect(allTLEs.some(item => item.name === 'ISS (ZARYA)')).toBe(true);
      expect(allTLEs.some(item => item.name === 'NOAA-18')).toBe(true);
    });

    it('should get TLE by name', () => {
      const issItem = tleManager.getTLEByName('ISS (ZARYA)');
      
      expect(issItem).toBeDefined();
      expect(issItem?.name).toBe('ISS (ZARYA)');
    });

    it('should return undefined for non-existent name', () => {
      const nonExistent = tleManager.getTLEByName('NON-EXISTENT SATELLITE');
      
      expect(nonExistent).toBeUndefined();
    });

    it('should get TLE by ID', () => {
      const allTLEs = tleManager.getTLEItems();
      const firstTLE = allTLEs[0];
      
      const foundTLE = tleManager.getTLEById(firstTLE.id);
      
      expect(foundTLE).toEqual(firstTLE);
    });

    it('should return undefined for non-existent ID', () => {
      const nonExistent = tleManager.getTLEById('non-existent-id');
      
      expect(nonExistent).toBeUndefined();
    });

    it('should get active TLE items', () => {
      const activeTLEs = tleManager.getActiveTLEItems();
      
      expect(Array.isArray(activeTLEs)).toBe(true);
      expect(activeTLEs.length).toBeGreaterThan(0);
    });
  });

  describe('Celestrak Categories', () => {
    it('should return available Celestrak categories', () => {
      const categories = tleManager.getCelestrakCategories();
      
      expect(Array.isArray(categories)).toBe(true);
      expect(categories.length).toBeGreaterThan(0);
      expect(categories[0]).toHaveProperty('name');
      expect(categories[0]).toHaveProperty('group');
      expect(categories[0]).toHaveProperty('description');
      expect(categories[0]).toHaveProperty('count');
    });
  });

  describe('Private Utility Methods', () => {
    beforeEach(async () => {
      const { loadSatelliteDatabase } = await import('@sim-sat/shared');
      (loadSatelliteDatabase as any).mockRejectedValue(new Error('Use default data'));
      await tleManager.initialize();
    });

    it('should extract epoch from TLE correctly', () => {
      // We can test this through the validation method which uses extractEpochFromTLE internally
      const result = tleManager.validateTLE(mockValidTLE);
      
      expect(result.isValid).toBe(true);
      expect(result.parsed?.epoch).toBeDefined();
      expect(typeof result.parsed?.epoch).toBe('number');
    });

    it('should handle epoch extraction from invalid TLE', () => {
      const invalidTLE = `Invalid
1 25544U 98067A   INVALID  .00002182  00000-0  40768-4 0  9991
2 25544  51.6461 339.7939 0001220  92.8340  67.3061 15.49312896368473`;

      const result = tleManager.validateTLE(invalidTLE);
      
      expect(result.isValid).toBe(false);
    });

    it('should extract NORAD ID from TLE correctly', () => {
      const result = tleManager.validateTLE(mockValidTLE);
      
      expect(result.isValid).toBe(true);
      expect(result.parsed?.noradId).toBe(25544);
    });

    it('should categorize satellites correctly from names', () => {
      // We can test this by checking the categories assigned to default TLEs
      const issItem = tleManager.getTLEByName('ISS (ZARYA)');
      const noaaItem = tleManager.getTLEByName('NOAA-18');
      
      expect(issItem?.category).toBe('stations');
      expect(noaaItem?.category).toBe('weather');
    });

    it('should generate descriptions from names', () => {
      const issItem = tleManager.getTLEByName('ISS (ZARYA)');
      const noaaItem = tleManager.getTLEByName('NOAA-18');
      
      expect(issItem?.description).toBe('International Space Station');
      expect(noaaItem?.description).toBe('Weather satellite');
    });
  });
}); 