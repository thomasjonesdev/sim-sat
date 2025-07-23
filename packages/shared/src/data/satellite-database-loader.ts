import type { EnhancedTLEItem } from '../types.js';

interface SatelliteDatabase {
  satellites: EnhancedTLEItem[];
  metadata: {
    lastUpdated: number;
    totalCount: number;
    activeCount: number;
    categories: string[];
    countries: string[];
    buildTimestamp: string;
    sources: {
      satcat: string;
      tle: string;
    };
  };
}

// No fallback data - we require the database to be built

let satelliteDatabase: SatelliteDatabase | null = null;

export async function loadSatelliteDatabase(): Promise<SatelliteDatabase> {
  if (satelliteDatabase) {
    return satelliteDatabase;
  }

  try {
    console.log('📡 Loading satellite database...');
    
    // Try to detect environment and load accordingly
    if (typeof window !== 'undefined') {
      // Browser environment - use fetch
      const response = await fetch('/satellite-database.json');
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      satelliteDatabase = await response.json() as SatelliteDatabase;
    } else {
      // Node.js environment - use dynamic import with assertion
      const { readFile } = await import('fs/promises');
      const { resolve, dirname } = await import('path');
      const { fileURLToPath } = await import('url');
      
      // Get current directory in ES modules
      const currentDir = dirname(fileURLToPath(import.meta.url));
      const filePath = resolve(currentDir, './satellite-database.json');
      const fileContent = await readFile(filePath, 'utf-8');
      satelliteDatabase = JSON.parse(fileContent) as SatelliteDatabase;
    }
    
    console.log(`📡 Loaded satellite database: ${satelliteDatabase.satellites.length} satellites`);
    return satelliteDatabase;
  } catch (error) {
    console.error('❌ Failed to load satellite database. Make sure to run "pnpm run build:data" first:', error);
    throw new Error('Satellite database not found. Please run "pnpm run build:data" to generate the database.');
  }
}

export function getSatelliteDatabase(): SatelliteDatabase | null {
  return satelliteDatabase;
}

export function convertToTLEItems(satellites: EnhancedTLEItem[]): EnhancedTLEItem[] {
  return satellites.map(sat => ({
    ...sat,
    // Ensure all required TLEItem fields are present
    isActive: false, // Will be managed by the TLE management system
    isDefault: false
  }));
} 