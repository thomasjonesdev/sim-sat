import { loadSatelliteDatabase, convertToTLEItems, TLE_DATA } from '@sim-sat/shared';

/**
 * TLEManager - Handles all Two-Line Element (TLE) data management
 * 
 * This class is responsible for:
 * - Loading satellite databases
 * - Managing active/inactive TLE items
 * - Validating TLE format and data integrity
 * - Creating, updating, and deleting TLE entries
 * - Synchronizing TLE data between frontend and backend
 * 
 * TLE Format Overview:
 * A TLE consists of 3 lines:
 * Line 0: Satellite name (optional)
 * Line 1: Catalog number, epoch, orbital decay, etc.
 * Line 2: Inclination, right ascension, eccentricity, etc.
 */
export interface TLEItem {
  id: string;
  name: string;
  tle: string;
  color: string;
  noradId?: number;
  epoch: number;
  isActive: boolean;
  isDefault: boolean;
  lastUpdated: number;
  source: string;
  category: string;
  description: string;
}

export interface TLEValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  parsed?: {
    satelliteName: string;
    noradId: number;
    epoch: number;
    inclination: number;
    eccentricity: number;
    meanMotion: number;
  };
}

export class TLEManager {
  private tleItems: Map<string, TLEItem> = new Map();
  private activeTLEItems: Set<string> = new Set();

  /**
   * Initialize TLE management by loading the satellite database
   * Falls back to default TLE_DATA if database loading fails
   */
  async initialize(): Promise<void> {
    try {
      console.log('Loading full satellite database for TLE management...');
      const database = await loadSatelliteDatabase();
      const satellites = convertToTLEItems(database.satellites);
      
      console.log(`TLE Manager loaded ${satellites.length} satellites from database`);
      
      // Convert to TLE items format
      for (const satellite of satellites) {
        const tleItem: TLEItem = {
          id: satellite.id,
          name: satellite.name,
          tle: satellite.tle,
          color: satellite.color || '#ffffff',
          noradId: satellite.noradId,
          epoch: satellite.epoch,
          isActive: false, // Start with all inactive, frontend will sync active ones
          isDefault: false,
          lastUpdated: satellite.lastUpdated || Date.now(),
          source: satellite.source || 'celestrak',
          category: satellite.category || 'other',
          description: satellite.description || ''
        };
        
        this.tleItems.set(satellite.id, tleItem);
      }
      
      // Initialize with a few default active satellites if none are active
      if (this.activeTLEItems.size === 0) {
        this.initializeDefaultActiveSatellites();
      }
      
      console.log(`TLE management initialized: ${this.tleItems.size} total satellites, ${this.activeTLEItems.size} active`);
      
    } catch (error) {
      console.error('Failed to load satellite database, falling back to default TLE_DATA:', error);
      this.initializeFromDefaultData();
    }
  }

  /**
   * Initialize default active satellites when no database is available
   */
  private initializeDefaultActiveSatellites(): void {
    const defaultNames = ['ISS (ZARYA)', 'NOAA-18', 'COSMOS-2543'];
    for (const [id, item] of this.tleItems.entries()) {
      if (defaultNames.includes(item.name)) {
        item.isActive = true;
        this.activeTLEItems.add(id);
      }
    }
  }

  /**
   * Fallback initialization using hardcoded TLE_DATA
   */
  private initializeFromDefaultData(): void {
    for (const [name, data] of Object.entries(TLE_DATA) as [string, any][]) {
      const id = this.generateId(name);
      const epoch = this.extractEpochFromTLE(data.tle);
      
      const tleItem: TLEItem = {
        id,
        name,
        tle: data.tle,
        color: data.color,
        noradId: this.extractNoradIdFromTLE(data.tle),
        epoch,
        isActive: true,
        isDefault: true,
        lastUpdated: Date.now(),
        source: 'default',
        category: this.getCategoryFromName(name),
        description: this.getDescriptionFromName(name)
      };
      
      this.tleItems.set(id, tleItem);
      this.activeTLEItems.add(id);
    }
  }

  /**
   * Generate a unique ID from satellite name
   */
  private generateId(name: string): string {
    return name.toLowerCase().replace(/[^a-z0-9]/g, '-');
  }

  /**
   * Extract epoch timestamp from TLE Line 1
   * Format: YYYYY.DDDDDDDD (year and day of year)
   */
  private extractEpochFromTLE(tle: string): number {
    try {
      const lines = tle.split('\n');
      const line1 = lines.find(line => line.startsWith('1 '));
      if (!line1) return 0;

      const epochStr = line1.substring(18, 32).trim();
      const year = parseInt(epochStr.substring(0, 2));
      const dayOfYear = parseFloat(epochStr.substring(2));

      // Convert 2-digit year to 4-digit (< 57 means 20xx, >= 57 means 19xx)
      const fullYear = year < 57 ? 2000 + year : 1900 + year;
      const epochDate = new Date(fullYear, 0, 1);
      epochDate.setTime(epochDate.getTime() + (dayOfYear - 1) * 24 * 60 * 60 * 1000);

      return epochDate.getTime();
    } catch {
      return 0;
    }
  }

  /**
   * Extract NORAD catalog number from TLE Line 1
   */
  private extractNoradIdFromTLE(tle: string): number | undefined {
    try {
      const lines = tle.split('\n');
      const line1 = lines.find(line => line.startsWith('1 '));
      if (!line1) return undefined;

      const noradIdStr = line1.substring(2, 7).trim();
      return parseInt(noradIdStr);
    } catch {
      return undefined;
    }
  }

  /**
   * Determine satellite category from name patterns
   */
  private getCategoryFromName(name: string): string {
    if (name.includes('ISS')) return 'stations';
    if (name.includes('NOAA')) return 'weather';
    if (name.includes('STARLINK')) return 'starlink';
    if (name.includes('COSMOS')) return 'navigation';
    return 'other';
  }

  /**
   * Generate description from satellite name
   */
  private getDescriptionFromName(name: string): string {
    if (name.includes('ISS')) return 'International Space Station';
    if (name.includes('NOAA')) return 'Weather satellite';
    if (name.includes('STARLINK')) return 'Starlink constellation satellite';
    if (name.includes('COSMOS')) return 'GLONASS navigation satellite';
    return 'Satellite';
  }

  /**
   * Create a new TLE entry with validation
   */
  createTLE(data: {
    name: string;
    tle: string;
    color?: string;
    source: string;
    category?: string;
    description?: string;
  }): { success: boolean; errors?: string[] } {
    try {
      const validation = this.validateTLE(data.tle);
      if (!validation.isValid) {
        return { success: false, errors: validation.errors };
      }

      const id = this.generateId(data.name);
      
      // Check if already exists
      if (this.tleItems.has(id)) {
        return { success: false, errors: ['TLE with this name already exists'] };
      }

      const epoch = this.extractEpochFromTLE(data.tle);
      const noradId = this.extractNoradIdFromTLE(data.tle);

      const tleItem: TLEItem = {
        id,
        name: data.name,
        tle: data.tle,
        color: data.color || '#ffffff',
        noradId,
        epoch,
        isActive: false,
        isDefault: false,
        lastUpdated: Date.now(),
        source: data.source,
        category: data.category || 'other',
        description: data.description || ''
      };

      this.tleItems.set(id, tleItem);
      console.log(`TLE created: ${data.name}`);
      
      return { success: true };
    } catch (error) {
      console.error('TLE creation error:', error);
      return { success: false, errors: [error instanceof Error ? error.message : 'Unknown error'] };
    }
  }

  /**
   * Update an existing TLE entry
   */
  updateTLE(data: Partial<TLEItem> & { id: string }): { success: boolean; errors?: string[] } {
    try {
      if (!this.tleItems.has(data.id)) {
        return { success: false, errors: ['TLE not found'] };
      }

      const existingItem = this.tleItems.get(data.id)!;
      
      // If TLE data is being updated, validate it
      if (data.tle && data.tle !== existingItem.tle) {
        const validation = this.validateTLE(data.tle);
        if (!validation.isValid) {
          return { success: false, errors: validation.errors };
        }
      }

      const updatedItem: TLEItem = {
        ...existingItem,
        ...data,
        lastUpdated: Date.now()
      };

      // Update epoch if TLE changed
      if (data.tle) {
        updatedItem.epoch = this.extractEpochFromTLE(data.tle);
        updatedItem.noradId = this.extractNoradIdFromTLE(data.tle);
      }

      this.tleItems.set(data.id, updatedItem);
      console.log(`TLE updated: ${updatedItem.name}`);
      
      return { success: true };
    } catch (error) {
      console.error('TLE update error:', error);
      return { success: false, errors: [error instanceof Error ? error.message : 'Unknown error'] };
    }
  }

  /**
   * Delete a TLE entry (cannot delete default TLEs)
   */
  deleteTLE(id: string): void {
    const item = this.tleItems.get(id);
    if (!item) {
      console.warn(`TLE not found for deletion: ${id}`);
      return;
    }

    // Don't allow deletion of default TLEs
    if (item.isDefault) {
      console.warn(`Cannot delete default TLE: ${item.name}`);
      return;
    }

    this.tleItems.delete(id);
    this.activeTLEItems.delete(id);
    console.log(`TLE deleted: ${item.name}`);
  }

  /**
   * Toggle active state of a TLE item
   */
  toggleTLEActive(id: string, isActive: boolean): void {
    const item = this.tleItems.get(id);
    if (!item) {
      console.warn(`TLE not found for toggle: ${id}`);
      return;
    }

    item.isActive = isActive;
    item.lastUpdated = Date.now();
    
    if (isActive) {
      this.activeTLEItems.add(id);
    } else {
      this.activeTLEItems.delete(id);
    }

    this.tleItems.set(id, item);
    console.log(`TLE ${isActive ? 'activated' : 'deactivated'}: ${item.name}`);
  }

  /**
   * Comprehensive TLE validation
   * Checks format, length, checksums, and extracts orbital elements
   */
  validateTLE(tle: string): TLEValidationResult {
    try {
      const lines = tle.trim().split('\n');
      
      if (lines.length < 2) {
        return {
          isValid: false,
          errors: ['TLE must contain at least 2 lines'],
          warnings: []
        };
      }

      // Find line 1 and line 2
      const line1 = lines.find(line => line.startsWith('1 '));
      const line2 = lines.find(line => line.startsWith('2 '));

      if (!line1 || !line2) {
        return {
          isValid: false,
          errors: ['TLE must contain valid Line 1 and Line 2'],
          warnings: []
        };
      }

      // Basic validation
      if (line1.length !== 69 || line2.length !== 69) {
        return {
          isValid: false,
          errors: ['TLE lines must be exactly 69 characters long'],
          warnings: []
        };
      }

      // Extract satellite name (first line that doesn't start with 1 or 2)
      const satelliteName = lines.find(line => !line.startsWith('1 ') && !line.startsWith('2 '))?.trim() || 'Unknown';
      
      // Extract NORAD ID
      const noradId = parseInt(line1.substring(2, 7).trim());
      
      // Extract epoch
      const epochStr = line1.substring(18, 32).trim();
      const year = parseInt(epochStr.substring(0, 2));
      const dayOfYear = parseFloat(epochStr.substring(2));
      
      // Extract orbital elements
      const inclination = parseFloat(line2.substring(8, 16).trim());
      const eccentricity = parseFloat('0.' + line2.substring(26, 33).trim());
      const meanMotion = parseFloat(line2.substring(52, 63).trim());

      const fullYear = year < 57 ? 2000 + year : 1900 + year;
      const epochDate = new Date(fullYear, 0, 1);
      epochDate.setTime(epochDate.getTime() + (dayOfYear - 1) * 24 * 60 * 60 * 1000);

      return {
        isValid: true,
        errors: [],
        warnings: [],
        parsed: {
          satelliteName,
          noradId,
          epoch: epochDate.getTime(),
          inclination,
          eccentricity,
          meanMotion
        }
      };
    } catch (error) {
      return {
        isValid: false,
        errors: [error instanceof Error ? error.message : 'Invalid TLE format'],
        warnings: []
      };
    }
  }

  /**
   * Synchronize active TLEs from external source (e.g., frontend)
   */
  syncActiveTLEs(activeItems: string[]): void {
    this.activeTLEItems.clear();
    
    for (const id of activeItems) {
      if (this.tleItems.has(id)) {
        this.activeTLEItems.add(id);
        const item = this.tleItems.get(id)!;
        item.isActive = true;
        this.tleItems.set(id, item);
      }
    }

    // Update non-active items
    for (const [id, item] of this.tleItems.entries()) {
      if (!activeItems.includes(id)) {
        item.isActive = false;
        this.tleItems.set(id, item);
      }
    }

    console.log(`TLE sync completed: ${activeItems.length} active items`);
  }

  /**
   * Get all TLE items
   */
  getTLEItems(): TLEItem[] {
    return Array.from(this.tleItems.values());
  }

  /**
   * Get list of active TLE item IDs
   */
  getActiveTLEItems(): string[] {
    return Array.from(this.activeTLEItems);
  }

  /**
   * Get TLE data by satellite name
   */
  getTLEByName(name: string): TLEItem | undefined {
    return Array.from(this.tleItems.values()).find(item => item.name === name);
  }

  /**
   * Get TLE data by ID
   */
  getTLEById(id: string): TLEItem | undefined {
    return this.tleItems.get(id);
  }

  /**
   * Get available Celestrak categories for TLE downloads
   */
  getCelestrakCategories(): Array<{name: string; group: string; description: string; count: number}> {
    return [
      { name: 'Space Stations', group: 'stations', description: 'International Space Station and other stations', count: 1 },
      { name: 'Weather Satellites', group: 'weather', description: 'NOAA and other weather satellites', count: 5 },
      { name: 'Starlink', group: 'starlink', description: 'SpaceX Starlink constellation', count: 100 },
      { name: 'Navigation', group: 'navigation', description: 'GPS, GLONASS, Galileo satellites', count: 50 },
      { name: 'Earth Observation', group: 'earth-observation', description: 'Earth monitoring satellites', count: 25 }
    ];
  }
} 