import { describe, it, expect } from 'vitest';

describe('index exports', () => {
  it('should export all types', async () => {
    const typesModule = await import('./types.js');
    // Types don't exist at runtime, but we can check the module imports
    expect(typesModule).toBeDefined();
  });

  it('should export all constants', async () => {
    const constantsModule = await import('./constants.js');
    expect(constantsModule.TLE_DATA).toBeDefined();
    expect(constantsModule.DEFAULT_CONFIG).toBeDefined();
    expect(constantsModule.EARTH_RADIUS_KM).toBeDefined();
    expect(constantsModule.SOCKET_EVENTS).toBeDefined();
    expect(constantsModule.FAILURE_TYPES).toBeDefined();
    expect(constantsModule.STATUS_COLORS).toBeDefined();
    expect(constantsModule.PANEL_COLORS).toBeDefined();
  });

  it('should export satellite database loader functions', async () => {
    const dataModule = await import('./data/satellite-database-loader.js');
    expect(dataModule.loadSatelliteDatabase).toBeDefined();
    expect(dataModule.getSatelliteDatabase).toBeDefined();
    expect(dataModule.convertToTLEItems).toBeDefined();
    expect(typeof dataModule.loadSatelliteDatabase).toBe('function');
    expect(typeof dataModule.getSatelliteDatabase).toBe('function');
    expect(typeof dataModule.convertToTLEItems).toBe('function');
  });

  it('should re-export everything from index', async () => {
    const indexModule = await import('./index.js');
    
    // Check that constants are re-exported
    expect(indexModule.TLE_DATA).toBeDefined();
    expect(indexModule.DEFAULT_CONFIG).toBeDefined();
    expect(indexModule.EARTH_RADIUS_KM).toBe(6371);
    
    // Check that functions are re-exported  
    expect(indexModule.loadSatelliteDatabase).toBeDefined();
    expect(indexModule.getSatelliteDatabase).toBeDefined();
    expect(indexModule.convertToTLEItems).toBeDefined();
    
    expect(typeof indexModule.loadSatelliteDatabase).toBe('function');
    expect(typeof indexModule.getSatelliteDatabase).toBe('function');
    expect(typeof indexModule.convertToTLEItems).toBe('function');
  });
}); 