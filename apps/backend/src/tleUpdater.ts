import { TLE_DATA } from '@sim-sat/shared';

interface CelestrakTLE {
  OBJECT_NAME: string;
  OBJECT_ID: string;
  EPOCH: string;
  MEAN_MOTION: number;
  ECCENTRICITY: number;
  INCLINATION: number;
  RA_OF_ASC_NODE: number;
  ARG_OF_PERICENTER: number;
  MEAN_ANOMALY: number;
  EPHEMERIS_TYPE: number;
  CLASSIFICATION_TYPE: string;
  NORAD_CAT_ID: number;
  ELEMENT_SET_NO: number;
  REV_AT_EPOCH: number;
  BSTAR: number;
  MEAN_MOTION_DOT: number;
  MEAN_MOTION_DDOT: number;
  TLE_LINE1: string;
  TLE_LINE2: string;
}

export class TLEUpdater {
  private static readonly CELESTRAK_BASE_URL = 'https://celestrak.org/NORAD/elements/gp.php';
  private static readonly UPDATE_INTERVAL_MS = 24 * 60 * 60 * 1000; // 24 hours
  private updateTimer: NodeJS.Timeout | null = null;

  // Celestrak group mappings for different satellite categories
  private static readonly CELESTRAK_GROUPS = {
    'ISS (ZARYA)': 'stations',
    'NOAA-18': 'weather',
    'STARLINK-1007': 'starlink',
    'COSMOS-2543': 'cosmos-2251-debris' // GLONASS navigation
  };

  // NORAD catalog numbers for specific satellites
  private static readonly NORAD_IDS = {
    'ISS (ZARYA)': 25544,
    'NOAA-18': 28654,
    'STARLINK-1007': 44713,
    'COSMOS-2543': 44299
  };

  constructor() {
    console.log('🛰️ TLE Updater initialized');
  }

  /**
   * Start automatic TLE updates
   */
  public startAutoUpdates(): void {
    console.log('🔄 Starting automatic TLE updates (24-hour interval)');
    
    // Update immediately on start
    this.updateAllTLEs().catch(error => {
      console.error('❌ Initial TLE update failed:', error);
    });

    // Schedule regular updates
    this.updateTimer = setInterval(() => {
      this.updateAllTLEs().catch(error => {
        console.error('❌ Scheduled TLE update failed:', error);
      });
    }, TLEUpdater.UPDATE_INTERVAL_MS);
  }

  /**
   * Stop automatic updates
   */
  public stopAutoUpdates(): void {
    if (this.updateTimer) {
      clearInterval(this.updateTimer);
      this.updateTimer = null;
      console.log('⏹️ Automatic TLE updates stopped');
    }
  }

  /**
   * Update all TLEs from Celestrak
   */
  public async updateAllTLEs(): Promise<boolean> {
    console.log('🔄 Updating all TLEs from Celestrak...');
    
    try {
      const updates = await Promise.allSettled(
        Object.keys(TLE_DATA).map(satelliteName => 
          this.updateSingleTLE(satelliteName)
        )
      );

      const successful = updates.filter(result => result.status === 'fulfilled').length;
      const failed = updates.length - successful;

      console.log(`✅ TLE Update Complete: ${successful} successful, ${failed} failed`);
      return failed === 0;

    } catch (error) {
      console.error('❌ TLE batch update failed:', error);
      return false;
    }
  }

  /**
   * Update a single satellite's TLE
   */
  public async updateSingleTLE(satelliteName: string): Promise<string | null> {
    const noradId = TLEUpdater.NORAD_IDS[satelliteName as keyof typeof TLEUpdater.NORAD_IDS];
    
    if (!noradId) {
      console.warn(`⚠️ No NORAD ID found for ${satelliteName}`);
      return null;
    }

    try {
      console.log(`🔄 Fetching TLE for ${satelliteName} (NORAD: ${noradId})`);
      
      // Try multiple endpoints for better reliability
      const endpoints = [
        `${TLEUpdater.CELESTRAK_BASE_URL}?CATNR=${noradId}&FORMAT=json`,
        `${TLEUpdater.CELESTRAK_BASE_URL}?CATNR=${noradId}&FORMAT=tle`,
      ];

      for (const endpoint of endpoints) {
        try {
                     // Create a promise that rejects after timeout
           const controller = new AbortController();
           const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout
           
           const response = await fetch(endpoint, {
             headers: {
               'User-Agent': 'sim-sat/1.0.0 (Educational Satellite Simulator)',
               'Accept': endpoint.includes('json') ? 'application/json' : 'text/plain'
             },
             signal: controller.signal
           });
           
           clearTimeout(timeoutId);

          if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
          }

          if (endpoint.includes('json')) {
            // Get response as text first to check if it's actually JSON
            const responseText = await response.text();
            
            // Check if response looks like JSON (starts with [ or {)
            if (responseText.trim().startsWith('[') || responseText.trim().startsWith('{')) {
              try {
                const data: CelestrakTLE[] = JSON.parse(responseText);
                if (data && data.length > 0) {
                  const tle = this.formatTLEFromJSON(data[0]);
                  if (tle) {
                    this.updateTLEData(satelliteName, tle);
                    console.log(`✅ Updated ${satelliteName} TLE (JSON format)`);
                    return tle;
                  }
                }
              } catch (jsonError) {
                console.warn(`⚠️ Failed to parse JSON response: ${responseText.substring(0, 100)}`);
                throw new Error(`Invalid JSON response: ${responseText.substring(0, 50)}...`);
              }
            } else {
              // Response is not JSON (probably an error message like "No GP data found")
              console.warn(`⚠️ JSON endpoint returned non-JSON response: ${responseText.substring(0, 100)}`);
              throw new Error(`Non-JSON response: ${responseText.substring(0, 50)}...`);
            }
          } else {
            const tleText = await response.text();
            if (tleText && tleText.trim() && !tleText.includes('No GP data found')) {
              const tle = this.formatTLEFromText(satelliteName, tleText);
              if (tle) {
                this.updateTLEData(satelliteName, tle);
                console.log(`✅ Updated ${satelliteName} TLE (text format)`);
                return tle;
              }
            } else {
              console.warn(`⚠️ No TLE data available for ${satelliteName}: ${tleText.substring(0, 50)}`);
              throw new Error(`No TLE data available: ${tleText.substring(0, 50)}...`);
            }
          }
        } catch (endpointError) {
          console.warn(`⚠️ Endpoint ${endpoint} failed:`, endpointError);
          continue; // Try next endpoint
        }
      }

      throw new Error('All endpoints failed');

    } catch (error) {
      console.error(`❌ Failed to update TLE for ${satelliteName}:`, error);
      return null;
    }
  }

  /**
   * Format TLE from Celestrak JSON response
   */
  private formatTLEFromJSON(data: CelestrakTLE): string | null {
    try {
      if (!data.TLE_LINE1 || !data.TLE_LINE2) {
        console.warn('⚠️ Invalid TLE data from JSON response');
        return null;
      }

      return `${data.OBJECT_NAME}\n${data.TLE_LINE1}\n${data.TLE_LINE2}`;
    } catch (error) {
      console.error('❌ Error formatting TLE from JSON:', error);
      return null;
    }
  }

  /**
   * Format TLE from text response
   */
  private formatTLEFromText(satelliteName: string, tleText: string): string | null {
    try {
      const lines = tleText.trim().split('\n').filter(line => line.trim());
      
      if (lines.length >= 2) {
        // Sometimes the name is included, sometimes not
        const line1 = lines.find(line => line.startsWith('1 '));
        const line2 = lines.find(line => line.startsWith('2 '));
        
        if (line1 && line2) {
          return `${satelliteName}\n${line1}\n${line2}`;
        }
      }

      console.warn('⚠️ Invalid TLE format in text response');
      return null;
    } catch (error) {
      console.error('❌ Error formatting TLE from text:', error);
      return null;
    }
  }

  /**
   * Update the TLE data in memory (this would typically update a database)
   */
  private updateTLEData(satelliteName: string, newTLE: string): void {
    // In a real application, you'd update a database here
    // For now, we'll update the in-memory constant
    const tleData = TLE_DATA as any;
    if (tleData[satelliteName]) {
      const oldTLE = tleData[satelliteName].tle;
      tleData[satelliteName].tle = newTLE;
      
      // Log the update with epoch comparison
      const oldEpoch = this.extractEpochFromTLE(oldTLE);
      const newEpoch = this.extractEpochFromTLE(newTLE);
      
      console.log(`📡 TLE Updated for ${satelliteName}:`);
      console.log(`   Old Epoch: ${oldEpoch ? new Date(oldEpoch).toISOString() : 'Unknown'}`);
      console.log(`   New Epoch: ${newEpoch ? new Date(newEpoch).toISOString() : 'Unknown'}`);
    }
  }

  /**
   * Extract epoch timestamp from TLE
   */
  private extractEpochFromTLE(tle: string): number | null {
    try {
      const lines = tle.split('\n');
      const line1 = lines.find(line => line.startsWith('1 '));
      
      if (!line1) return null;

      // Extract epoch day (position 20-32 in line 1)
      const epochStr = line1.substring(18, 32).trim();
      const year = parseInt(epochStr.substring(0, 2));
      const dayOfYear = parseFloat(epochStr.substring(2));

      // Convert 2-digit year to 4-digit (assume 1957-2056 range)
      const fullYear = year < 57 ? 2000 + year : 1900 + year;

      // Convert day of year to actual date
      const epochDate = new Date(fullYear, 0, 1);
      epochDate.setTime(epochDate.getTime() + (dayOfYear - 1) * 24 * 60 * 60 * 1000);

      return epochDate.getTime();
    } catch (error) {
      console.error('❌ Error extracting epoch from TLE:', error);
      return null;
    }
  }

  /**
   * Check age of current TLEs
   */
  public checkTLEAges(): void {
    console.log('🕒 Checking TLE ages...');
    
    Object.entries(TLE_DATA).forEach(([name, data]: [string, any]) => {
      const epoch = this.extractEpochFromTLE(data.tle);
      if (epoch) {
        const ageMs = Date.now() - epoch;
        const ageDays = Math.floor(ageMs / (24 * 60 * 60 * 1000));
        
        if (ageDays > 7) {
          console.warn(`⚠️ ${name} TLE is ${ageDays} days old`);
        } else if (ageDays > 3) {
          console.log(`📅 ${name} TLE is ${ageDays} days old`);
        } else {
          console.log(`✅ ${name} TLE is ${ageDays} days old (fresh)`);
        }
      }
    });
  }

  /**
   * Get TLE age for a specific satellite
   */
  public getTLEAge(satelliteName: string): number | null {
    const tleData = TLE_DATA[satelliteName as keyof typeof TLE_DATA];
    if (!tleData) return null;

    const epoch = this.extractEpochFromTLE(tleData.tle);
    if (!epoch) return null;

    return Math.floor((Date.now() - epoch) / (24 * 60 * 60 * 1000));
  }
} 