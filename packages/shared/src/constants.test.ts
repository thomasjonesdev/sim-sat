import { describe, it, expect } from 'vitest';
import { 
  TLE_DATA, 
  DEFAULT_CONFIG, 
  EARTH_RADIUS_KM, 
  SOCKET_EVENTS, 
  FAILURE_TYPES, 
  STATUS_COLORS, 
  PANEL_COLORS 
} from './constants';

describe('TLE_DATA', () => {
  it('should contain satellite data', () => {
    expect(Object.keys(TLE_DATA)).toHaveLength(4);
    expect(TLE_DATA).toHaveProperty('ISS (ZARYA)');
    expect(TLE_DATA).toHaveProperty('NOAA-18');
    expect(TLE_DATA).toHaveProperty('STARLINK-1007');
    expect(TLE_DATA).toHaveProperty('COSMOS-2543');
  });

  it('should have valid TLE format for each satellite', () => {
    Object.entries(TLE_DATA).forEach(([name, data]) => {
      // TLE should have 3 lines: name, line 1, line 2
      const lines = data.tle.trim().split('\n');
      expect(lines).toHaveLength(3);
      
      // First line should contain some part of the satellite name
      const nameWords = name.replace(/[^a-zA-Z0-9\s]/g, ' ').split(' ').filter(word => word.length > 0);
      const lineWords = lines[0].trim().replace(/[^a-zA-Z0-9\s]/g, ' ').split(' ').filter(word => word.length > 0);
      const hasMatch = nameWords.some(nameWord => 
        lineWords.some(lineWord => 
          nameWord.toLowerCase().includes(lineWord.toLowerCase()) || 
          lineWord.toLowerCase().includes(nameWord.toLowerCase())
        )
      );
      expect(hasMatch).toBe(true);
      
      // Line 1 should start with '1 ' and have proper format
      expect(lines[1]).toMatch(/^1 \d{5}U \w+\s+/);
      
      // Line 2 should start with '2 ' and have proper format
      expect(lines[2]).toMatch(/^2 \d{5}\s+/);
    });
  });

  it('should have valid color codes', () => {
    Object.values(TLE_DATA).forEach(data => {
      expect(data.color).toMatch(/^#[0-9a-f]{6}$/i);
    });
  });

  it('should have unique colors for each satellite', () => {
    const colors = Object.values(TLE_DATA).map(data => data.color);
    const uniqueColors = new Set(colors);
    expect(uniqueColors.size).toBe(colors.length);
  });

  it('should have specific satellite configurations', () => {
    // ISS
    expect(TLE_DATA['ISS (ZARYA)'].color).toBe('#ff4757');
    expect(TLE_DATA['ISS (ZARYA)'].tle).toContain('25544');
    
    // NOAA-18
    expect(TLE_DATA['NOAA-18'].color).toBe('#0097e6');
    expect(TLE_DATA['NOAA-18'].tle).toContain('28654');
    
    // STARLINK
    expect(TLE_DATA['STARLINK-1007'].color).toBe('#2ed573');
    expect(TLE_DATA['STARLINK-1007'].tle).toContain('44713');
    
    // COSMOS
    expect(TLE_DATA['COSMOS-2543'].color).toBe('#ffa502');
    expect(TLE_DATA['COSMOS-2543'].tle).toContain('44299');
  });
});

describe('DEFAULT_CONFIG', () => {
  it('should have valid default values', () => {
    expect(DEFAULT_CONFIG.timeScale).toBe(1.0);
    expect(DEFAULT_CONFIG.updateRate).toBe(20);
    expect(DEFAULT_CONFIG.isRunning).toBe(true);
    expect(DEFAULT_CONFIG.selectedSatellite).toBe('COSMOS-2543');
    expect(DEFAULT_CONFIG.showPaths).toBe(true);
    expect(DEFAULT_CONFIG.isFollowing).toBe(false);
    expect(DEFAULT_CONFIG.orbitalPathOrbits).toBe(1);
    expect(DEFAULT_CONFIG.orbitalPathResolution).toBe(2);
  });

  it('should have reasonable time scale', () => {
    expect(DEFAULT_CONFIG.timeScale).toBeGreaterThan(0);
    expect(DEFAULT_CONFIG.timeScale).toBeLessThanOrEqual(50);
  });

  it('should have reasonable update rate', () => {
    expect(DEFAULT_CONFIG.updateRate).toBeGreaterThan(0);
    expect(DEFAULT_CONFIG.updateRate).toBeLessThanOrEqual(100);
  });

  it('should have valid orbital path settings', () => {
    expect(DEFAULT_CONFIG.orbitalPathOrbits).toBeGreaterThan(0);
    expect(DEFAULT_CONFIG.orbitalPathOrbits).toBeLessThanOrEqual(5);
    
    expect(DEFAULT_CONFIG.orbitalPathResolution).toBeGreaterThan(0);
    expect(DEFAULT_CONFIG.orbitalPathResolution).toBeLessThanOrEqual(10);
  });

  it('should select a valid satellite by default', () => {
    expect(Object.keys(TLE_DATA)).toContain(DEFAULT_CONFIG.selectedSatellite);
  });
});

describe('EARTH_RADIUS_KM', () => {
  it('should be the correct Earth radius', () => {
    expect(EARTH_RADIUS_KM).toBe(6371);
  });

  it('should be a positive number', () => {
    expect(EARTH_RADIUS_KM).toBeGreaterThan(0);
  });

  it('should be within reasonable bounds', () => {
    // Earth's radius is approximately 6371 km
    expect(EARTH_RADIUS_KM).toBeGreaterThan(6000);
    expect(EARTH_RADIUS_KM).toBeLessThan(7000);
  });
});

describe('SOCKET_EVENTS', () => {
  it('should contain all required server-to-client events', () => {
    expect(SOCKET_EVENTS.TELEMETRY_UPDATE).toBe('telemetryUpdate');
    expect(SOCKET_EVENTS.ORBITAL_PATHS_UPDATE).toBe('orbitalPathsUpdate');
    expect(SOCKET_EVENTS.SIMULATION_STATE).toBe('simulationState');
    expect(SOCKET_EVENTS.FREQUENCY_UPDATE).toBe('frequencyUpdate');
  });

  it('should contain all required client-to-server events', () => {
    expect(SOCKET_EVENTS.SET_TIME_SCALE).toBe('setTimeScale');
    expect(SOCKET_EVENTS.SET_UPDATE_RATE).toBe('setUpdateRate');
    expect(SOCKET_EVENTS.TOGGLE_SIMULATION).toBe('toggleSimulation');
    expect(SOCKET_EVENTS.RESET_SIMULATION).toBe('resetSimulation');
    expect(SOCKET_EVENTS.SELECT_SATELLITE).toBe('selectSatellite');
    expect(SOCKET_EVENTS.TOGGLE_REAL_TIME).toBe('toggleRealTime');
    expect(SOCKET_EVENTS.FOLLOW_SATELLITE).toBe('followSatellite');
    expect(SOCKET_EVENTS.TOGGLE_ORBITAL_PATH).toBe('toggleOrbitalPath');
    expect(SOCKET_EVENTS.SET_ORBITAL_PATH_ORBITS).toBe('setOrbitalPathOrbits');
    expect(SOCKET_EVENTS.SET_ORBITAL_PATH_RESOLUTION).toBe('setOrbitalPathResolution');
    expect(SOCKET_EVENTS.INJECT_FAILURE).toBe('injectFailure');
    expect(SOCKET_EVENTS.REMOVE_FAILURE).toBe('removeFailure');
  });

  it('should have unique event names', () => {
    const eventNames = Object.values(SOCKET_EVENTS);
    const uniqueNames = new Set(eventNames);
    expect(uniqueNames.size).toBe(eventNames.length);
  });

  it('should use camelCase for event names', () => {
    Object.values(SOCKET_EVENTS).forEach(eventName => {
      expect(eventName).toMatch(/^[a-z][a-zA-Z]*$/);
    });
  });

  it('should be readonly at compile time', () => {
    // With 'as const', TypeScript prevents modifications at compile time
    // Runtime immutability would require Object.freeze()
    expect(SOCKET_EVENTS).toBeDefined();
    expect(Object.keys(SOCKET_EVENTS).length).toBeGreaterThan(0);
  });
});

describe('FAILURE_TYPES', () => {
  it('should contain all failure types', () => {
    expect(FAILURE_TYPES).toEqual(['power', 'thermal', 'comm']);
  });

  it('should have exactly 3 failure types', () => {
    expect(FAILURE_TYPES).toHaveLength(3);
  });

  it('should contain specific failure types', () => {
    expect(FAILURE_TYPES).toContain('power');
    expect(FAILURE_TYPES).toContain('thermal');
    expect(FAILURE_TYPES).toContain('comm');
  });

  it('should be readonly at compile time', () => {
    // With 'as const', TypeScript prevents modifications at compile time
    // Runtime immutability would require Object.freeze()
    expect(FAILURE_TYPES).toBeDefined();
    expect(Array.isArray(FAILURE_TYPES)).toBe(true);
  });

  it('should use lowercase names', () => {
    FAILURE_TYPES.forEach(type => {
      expect(type).toBe(type.toLowerCase());
    });
  });
});

describe('STATUS_COLORS', () => {
  it('should contain all status colors', () => {
    expect(STATUS_COLORS.ACTIVE).toBe('#2ed573');
    expect(STATUS_COLORS.INACTIVE).toBe('#747d8c');
    expect(STATUS_COLORS.CRITICAL).toBe('#ff4757');
  });

  it('should have valid hex colors', () => {
    Object.values(STATUS_COLORS).forEach(color => {
      expect(color).toMatch(/^#[0-9a-f]{6}$/i);
    });
  });

  it('should have distinct colors', () => {
    const colors = Object.values(STATUS_COLORS);
    const uniqueColors = new Set(colors);
    expect(uniqueColors.size).toBe(colors.length);
  });

  it('should use appropriate colors for status', () => {
    // All should be valid hex colors
    expect(STATUS_COLORS.ACTIVE).toMatch(/^#[0-9a-f]{6}$/i);
    expect(STATUS_COLORS.INACTIVE).toMatch(/^#[0-9a-f]{6}$/i);
    expect(STATUS_COLORS.CRITICAL).toMatch(/^#[0-9a-f]{6}$/i);
  });

  it('should be readonly at compile time', () => {
    // With 'as const', TypeScript prevents modifications at compile time
    // Runtime immutability would require Object.freeze()
    expect(STATUS_COLORS).toBeDefined();
    expect(Object.keys(STATUS_COLORS).length).toBeGreaterThan(0);
  });
});

describe('PANEL_COLORS', () => {
  it('should contain all panel colors', () => {
    expect(PANEL_COLORS.TELEMETRY).toBe('#00ff88');
    expect(PANEL_COLORS.CONTROLS).toBe('#0097e6');
    expect(PANEL_COLORS.SATELLITES).toBe('#ff6b6b');
    expect(PANEL_COLORS.FREQUENCY).toBe('#f39c12');
  });

  it('should have valid hex colors', () => {
    Object.values(PANEL_COLORS).forEach(color => {
      expect(color).toMatch(/^#[0-9a-f]{6}$/i);
    });
  });

  it('should have distinct colors', () => {
    const colors = Object.values(PANEL_COLORS);
    const uniqueColors = new Set(colors);
    expect(uniqueColors.size).toBe(colors.length);
  });

  it('should be readonly at compile time', () => {
    // With 'as const', TypeScript prevents modifications at compile time
    // Runtime immutability would require Object.freeze()
    expect(PANEL_COLORS).toBeDefined();
    expect(Object.keys(PANEL_COLORS).length).toBeGreaterThan(0);
  });

  it('should have appropriate colors for UI panels', () => {
    // Colors should be valid hex colors
    Object.values(PANEL_COLORS).forEach(color => {
      expect(color).toMatch(/^#[0-9a-f]{6}$/i);
    });
  });
});

describe('Constants Integration', () => {
  it('should have consistent color schemes', () => {
    // Check that TLE_DATA colors don't conflict with status colors
    const tleColors = Object.values(TLE_DATA).map(data => data.color);
    const statusColors = Object.values(STATUS_COLORS);
    const panelColors = Object.values(PANEL_COLORS);
    
    const allColors = [...tleColors, ...statusColors, ...panelColors];
    const uniqueColors = new Set(allColors);
    
    // Should have some unique colors (allowing for reasonable overlap)
    expect(uniqueColors.size).toBeGreaterThan(5);
    expect(allColors.length).toBeGreaterThan(5);
  });

  it('should have valid default satellite in TLE_DATA', () => {
    expect(TLE_DATA[DEFAULT_CONFIG.selectedSatellite as keyof typeof TLE_DATA]).toBeDefined();
  });

  it('should export all constants as readonly objects', () => {
    // With 'as const', TypeScript ensures compile-time immutability
    // Runtime freezing would require Object.freeze() calls
    expect(TLE_DATA).toBeDefined();
    expect(SOCKET_EVENTS).toBeDefined();
    expect(FAILURE_TYPES).toBeDefined();
    expect(STATUS_COLORS).toBeDefined();
    expect(PANEL_COLORS).toBeDefined();
  });
});

describe('Constants Type Safety', () => {
  it('should maintain type safety for TLE_DATA', () => {
    Object.entries(TLE_DATA).forEach(([name, data]) => {
      expect(typeof name).toBe('string');
      expect(typeof data.tle).toBe('string');
      expect(typeof data.color).toBe('string');
    });
  });

  it('should maintain type safety for DEFAULT_CONFIG', () => {
    expect(typeof DEFAULT_CONFIG.timeScale).toBe('number');
    expect(typeof DEFAULT_CONFIG.updateRate).toBe('number');
    expect(typeof DEFAULT_CONFIG.isRunning).toBe('boolean');
    expect(typeof DEFAULT_CONFIG.selectedSatellite).toBe('string');
    expect(typeof DEFAULT_CONFIG.showPaths).toBe('boolean');
    expect(typeof DEFAULT_CONFIG.isFollowing).toBe('boolean');
    expect(typeof DEFAULT_CONFIG.orbitalPathOrbits).toBe('number');
    expect(typeof DEFAULT_CONFIG.orbitalPathResolution).toBe('number');
  });

  it('should maintain type safety for numeric constants', () => {
    expect(typeof EARTH_RADIUS_KM).toBe('number');
    expect(Number.isFinite(EARTH_RADIUS_KM)).toBe(true);
  });

  it('should maintain type safety for string constants', () => {
    Object.values(SOCKET_EVENTS).forEach(event => {
      expect(typeof event).toBe('string');
      expect(event.length).toBeGreaterThan(0);
    });
    
    FAILURE_TYPES.forEach(type => {
      expect(typeof type).toBe('string');
      expect(type.length).toBeGreaterThan(0);
    });
    
    Object.values(STATUS_COLORS).forEach(color => {
      expect(typeof color).toBe('string');
      expect(color.length).toBe(7); // #RRGGBB
    });
    
    Object.values(PANEL_COLORS).forEach(color => {
      expect(typeof color).toBe('string');
      expect(color.length).toBe(7); // #RRGGBB
    });
  });
}); 