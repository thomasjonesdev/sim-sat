import { writeFileSync, existsSync, mkdirSync, readFileSync } from 'fs';
import { join } from 'path';

interface SatCatEntry {
  intlDes: string;
  noradId: number;
  status: string;
  name: string;
  country: string;
  launchDate: string;
  site: string;
  decayDate?: string;
  period: number;
  inclination: number;
  apogee: number;
  perigee: number;
  radarCrossSection?: number;
}

interface TLEEntry {
  noradId: number;
  name: string;
  line1: string;
  line2: string;
}

interface EnhancedSatellite {
  id: string;
  noradId: number;
  name: string;
  tle?: string;
  intlDes?: string;
  launchDate?: string;
  country?: string;
  launchSite?: string;
  decayDate?: string;
  period?: number;
  inclination?: number;
  apogee?: number;
  perigee?: number;
  radarCrossSection?: number;
  status?: string;
  color: string;
  category: string;
  source: 'celestrak';
  lastUpdated: number;
  epoch?: number;
  isActive: boolean;
  isDefault: boolean;
}

class SatelliteDataBuilder {
  private static readonly SATCAT_URL = 'https://celestrak.org/pub/satcat.txt';
  private static readonly TLE_URL = 'https://celestrak.org/NORAD/elements/gp.php?GROUP=active&FORMAT=tle';
  private static readonly OUTPUT_DIR = './packages/shared/src/data';
  private static readonly OUTPUT_FILE = 'satellite-database.json';
  
  private static readonly CATEGORY_MAPPING: Record<string, string> = {
    'STARLINK': 'communications',
    'ONEWEB': 'communications', 
    'IRIDIUM': 'communications',
    'GLOBALSTAR': 'communications',
    'ISS': 'stations',
    'TIANGONG': 'stations',
    'NOAA': 'weather',
    'GOES': 'weather',
    'METEOSAT': 'weather',
    'COSMOS': 'navigation',
    'GPS': 'navigation',
    'GALILEO': 'navigation',
    'BEIDOU': 'navigation',
    'GLONASS': 'navigation',
    'HUBBLE': 'science',
    'JWST': 'science',
    'TERRA': 'earth-observation',
    'AQUA': 'earth-observation',
    'LANDSAT': 'earth-observation',
    'SENTINEL': 'earth-observation'
  };

  private static readonly COLOR_PALETTE = [
    '#abfd10', '#a4d4a2', '#b4dde7', '#51393e', '#c5c3c4', 
    '#8fbc8f', '#87ceeb', '#dda0dd', '#f0e68c', '#cd853f',
    '#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#feca57',
    '#ff9ff3', '#54a0ff', '#5f27cd', '#00d2d3', '#ff9f43',
    '#ee5253', '#0abde3', '#10ac84', '#222f3e', '#576574'
  ];

  async fetchWithRetry(url: string, maxRetries = 3): Promise<string> {
    for (let i = 0; i < maxRetries; i++) {
      try {
        console.log(`📡 Fetching ${url} (attempt ${i + 1}/${maxRetries})`);
        
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout
        
        const response = await fetch(url, {
          headers: {
            'User-Agent': 'sim-sat/1.0.0 (Educational Satellite Simulator)',
            'Accept': 'text/plain'
          },
          signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        const data = await response.text();
        console.log(`✅ Successfully fetched ${data.length} characters from ${url}`);
        return data;
        
      } catch (error) {
        console.warn(`⚠️ Attempt ${i + 1} failed:`, error);
        if (i === maxRetries - 1) throw error;
        
        // Wait before retrying
        await new Promise(resolve => setTimeout(resolve, 2000 * (i + 1)));
      }
    }
    throw new Error('All retry attempts failed');
  }

  parseSatCat(satcatText: string): Map<number, SatCatEntry> {
    console.log('🔍 Parsing satellite catalog data...');
    const entries = new Map<number, SatCatEntry>();
    const lines = satcatText.split('\n').filter(line => line.trim());
    
    let parsed = 0;
    let skipped = 0;
    
    for (const line of lines) {
      try {
        // The satcat format is fixed-width with specific positions
        if (line.length < 100) continue; // Skip incomplete lines
        
        const intlDes = line.substring(0, 11).trim();
        const noradIdStr = line.substring(13, 18).trim();
        const status = line.substring(21, 22).trim();
        const name = line.substring(23, 47).trim();
        const country = line.substring(49, 52).trim();
        const launchDate = line.substring(56, 66).trim();
        const site = line.substring(68, 73).trim();
        const decayDate = line.substring(75, 85).trim();
        const periodStr = line.substring(87, 93).trim();
        const inclinationStr = line.substring(96, 101).trim();
        const apogeeStr = line.substring(103, 108).trim();
        const perigeeStr = line.substring(110, 115).trim();
        const rcsStr = line.substring(117, 123).trim();
        
        const noradId = parseInt(noradIdStr);
        if (isNaN(noradId)) continue;
        
        const period = parseFloat(periodStr) || 0;
        const inclination = parseFloat(inclinationStr) || 0;
        const apogee = parseInt(apogeeStr) || 0;
        const perigee = parseInt(perigeeStr) || 0;
        const radarCrossSection = rcsStr && rcsStr !== 'N/A' ? parseFloat(rcsStr) : undefined;
        
        // Parse launch date to ISO format
        let isoLaunchDate = '';
        if (launchDate && launchDate.length >= 10) {
          try {
            const year = parseInt(launchDate.substring(0, 4));
            const month = parseInt(launchDate.substring(5, 7));
            const day = parseInt(launchDate.substring(8, 10));
            isoLaunchDate = `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
          } catch {
            isoLaunchDate = launchDate;
          }
        }


        
        entries.set(noradId, {
          intlDes,
          noradId,
          status,
          name,
          country,
          launchDate: isoLaunchDate,
          site,
          decayDate: decayDate && decayDate !== 'N/A' ? decayDate : undefined,
          period,
          inclination,
          apogee,
          perigee,
          radarCrossSection
        });
        
        parsed++;
      } catch (error) {
        skipped++;
        if (skipped < 10) { // Only log first few errors to avoid spam
          console.warn(`⚠️ Failed to parse line: ${line.substring(0, 50)}...`);
        }
      }
    }
    
    console.log(`✅ Parsed ${parsed} satellite catalog entries, skipped ${skipped} invalid lines`);
    return entries;
  }

  parseTLE(tleText: string): Map<number, TLEEntry> {
    console.log('🛰️ Parsing TLE data...');
    const entries = new Map<number, TLEEntry>();
    const lines = tleText.split('\n').filter(line => line.trim());
    
    let parsed = 0;
    let skipped = 0;
    
    for (let i = 0; i < lines.length; i += 3) {
      try {
        if (i + 2 >= lines.length) break;
        
        const name = lines[i].trim();
        const line1 = lines[i + 1].trim();
        const line2 = lines[i + 2].trim();
        
        if (!line1.startsWith('1 ') || !line2.startsWith('2 ')) {
          skipped++;
          continue;
        }
        
        // Extract NORAD ID from line 1
        const noradIdStr = line1.substring(2, 7).trim();
        const noradId = parseInt(noradIdStr);
        
        if (isNaN(noradId)) {
          skipped++;
          continue;
        }
        
        entries.set(noradId, {
          noradId,
          name,
          line1,
          line2
        });
        
        parsed++;
      } catch (error) {
        skipped++;
      }
    }
    
    console.log(`✅ Parsed ${parsed} TLE entries, skipped ${skipped} invalid entries`);
    return entries;
  }

  categorizeStatellite(name: string): string {
    const upperName = name.toUpperCase();
    
    for (const [keyword, category] of Object.entries(SatelliteDataBuilder.CATEGORY_MAPPING)) {
      if (upperName.includes(keyword)) {
        return category;
      }
    }
    
    // Default categories based on common patterns
    if (upperName.includes('DEB') || upperName.includes('DEBRIS')) return 'debris';
    if (upperName.includes('R/B') || upperName.includes('ROCKET')) return 'rocket-bodies';
    if (upperName.includes('CUBESAT') || upperName.includes('CUBE')) return 'cubesats';
    
    return 'other';
  }

  getColorForSatellite(index: number): string {
    return SatelliteDataBuilder.COLOR_PALETTE[index % SatelliteDataBuilder.COLOR_PALETTE.length];
  }

  generateId(name: string, noradId: number): string {
    return `${name.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${noradId}`;
  }

  extractEpochFromTLE(tle: string): number | null {
    try {
      const lines = tle.split('\n');
      const line1 = lines.find(line => line.startsWith('1 '));
      if (!line1) return null;

      const epochStr = line1.substring(18, 32).trim();
      const year = parseInt(epochStr.substring(0, 2));
      const dayOfYear = parseFloat(epochStr.substring(2));

      const fullYear = year < 57 ? 2000 + year : 1900 + year;
      const epochDate = new Date(fullYear, 0, 1);
      epochDate.setTime(epochDate.getTime() + (dayOfYear - 1) * 24 * 60 * 60 * 1000);

      return epochDate.getTime();
    } catch (error) {
      return null;
    }
  }

  async build(): Promise<void> {
    try {
      console.log('🚀 Starting satellite database build...');
      
      // Try to fetch fresh data from external APIs
      let satcatText: string | null = null;
      let tleText: string | null = null;
      let useFallback = false;
      
      try {
        console.log('📡 Attempting to fetch fresh satellite data from external APIs...');
        const [fetchedSatcatText, fetchedTleText] = await Promise.all([
          this.fetchWithRetry(SatelliteDataBuilder.SATCAT_URL),
          this.fetchWithRetry(SatelliteDataBuilder.TLE_URL)
        ]);
        satcatText = fetchedSatcatText;
        tleText = fetchedTleText;
        console.log('✅ Successfully fetched fresh data from external APIs');
      } catch (fetchError) {
        console.warn('⚠️ Failed to fetch fresh data from external APIs:', fetchError);
        console.log('🔄 Attempting to use existing satellite database...');
        
        try {
          // Try to load existing database as fallback
          const outputPath = join(SatelliteDataBuilder.OUTPUT_DIR, SatelliteDataBuilder.OUTPUT_FILE);
          if (existsSync(outputPath)) {
            console.log('📄 Found existing satellite database, using as fallback');
            useFallback = true;
          } else {
            throw new Error('No existing database found for fallback');
          }
        } catch (fallbackError) {
          console.error('❌ No existing database available for fallback');
          throw new Error('Failed to fetch fresh data and no existing database available');
        }
      }
      
      if (useFallback) {
        console.log('⚠️ Using existing satellite database (external APIs unavailable)');
        
        // Still copy existing database to public directories
        try {
          const outputPath = join(SatelliteDataBuilder.OUTPUT_DIR, SatelliteDataBuilder.OUTPUT_FILE);
          const existingData = JSON.stringify(JSON.parse(readFileSync(outputPath, 'utf-8')), null, 2);
          
          // Copy to frontend and backend public directories
          const frontendPublicDir = './apps/frontend/public';
          const backendPublicDir = './apps/backend/public';
          const frontendPublicPath = join(frontendPublicDir, SatelliteDataBuilder.OUTPUT_FILE);
          const backendPublicPath = join(backendPublicDir, SatelliteDataBuilder.OUTPUT_FILE);
          
          try {
            if (!existsSync(frontendPublicDir)) {
              mkdirSync(frontendPublicDir, { recursive: true });
            }
            writeFileSync(frontendPublicPath, existingData);
            console.log(`📁 Copied existing database to frontend public: ${frontendPublicPath}`);
          } catch (error) {
            console.warn(`⚠️ Could not copy to frontend public directory: ${error}`);
          }
          
          try {
            if (!existsSync(backendPublicDir)) {
              mkdirSync(backendPublicDir, { recursive: true });
            }
            writeFileSync(backendPublicPath, existingData);
            console.log(`📁 Copied existing database to backend public: ${backendPublicPath}`);
          } catch (error) {
            console.warn(`⚠️ Could not copy to backend public directory: ${error}`);
          }
          
        } catch (copyError) {
          console.warn('⚠️ Could not copy existing database to public directories:', copyError);
        }
        
        console.log('ℹ️ Database build completed using existing fallback data');
        return;
      }
      
      // Parse the data (we know these are not null since useFallback is false)
      const satcatEntries = this.parseSatCat(satcatText!);
      const tleEntries = this.parseTLE(tleText!);
      
      console.log('🔄 Combining satellite catalog and TLE data...');
      
      // Combine the data
      const combinedSatellites: EnhancedSatellite[] = [];
      let colorIndex = 0;
      
      // Start with TLE entries (active satellites)
      for (const [noradId, tleEntry] of tleEntries) {
        const satcatEntry = satcatEntries.get(noradId);
        
        // Extract epoch from TLE for age calculation
        const epoch = this.extractEpochFromTLE(`${tleEntry.name}\n${tleEntry.line1}\n${tleEntry.line2}`);
        
        const satellite: EnhancedSatellite = {
          id: this.generateId(tleEntry.name, noradId),
          noradId,
          name: tleEntry.name,
          tle: `${tleEntry.name}\n${tleEntry.line1}\n${tleEntry.line2}`,
          color: this.getColorForSatellite(colorIndex++),
          category: this.categorizeStatellite(tleEntry.name),
          source: 'celestrak',
          lastUpdated: Date.now(),
          epoch: epoch || Date.now(),
          isActive: false,
          isDefault: false,
          
          // Add catalog metadata if available
          ...(satcatEntry && {
            intlDes: satcatEntry.intlDes,
            launchDate: satcatEntry.launchDate,
            country: satcatEntry.country,
            launchSite: satcatEntry.site,
            decayDate: satcatEntry.decayDate,
            period: satcatEntry.period,
            inclination: satcatEntry.inclination,
            apogee: satcatEntry.apogee,
            perigee: satcatEntry.perigee,
            radarCrossSection: satcatEntry.radarCrossSection,
            status: satcatEntry.status
          })
        };
        
        combinedSatellites.push(satellite);
      }
      
      // Sort by name for better organization
      combinedSatellites.sort((a, b) => a.name.localeCompare(b.name));
      
      // Create output directory if it doesn't exist
      const outputDir = join(process.cwd(), SatelliteDataBuilder.OUTPUT_DIR);
      if (!existsSync(outputDir)) {
        mkdirSync(outputDir, { recursive: true });
      }
      
      // Create the database object
      const database = {
        satellites: combinedSatellites,
        metadata: {
          lastUpdated: Date.now(),
          totalCount: combinedSatellites.length,
          activeCount: combinedSatellites.filter(s => s.tle).length,
          categories: [...new Set(combinedSatellites.map(s => s.category))].sort(),
          countries: [...new Set(combinedSatellites.map(s => s.country).filter(Boolean))].sort(),
          buildTimestamp: new Date().toISOString(),
          sources: {
            satcat: SatelliteDataBuilder.SATCAT_URL,
            tle: SatelliteDataBuilder.TLE_URL
          }
        }
      };
      
      // Write to file
      const outputPath = join(outputDir, SatelliteDataBuilder.OUTPUT_FILE);
      writeFileSync(outputPath, JSON.stringify(database, null, 2));
      
      // Also copy to frontend and backend public directories for access
      const frontendPublicDir = './apps/frontend/public';
      const backendPublicDir = './apps/backend/public';
      const frontendPublicPath = join(frontendPublicDir, SatelliteDataBuilder.OUTPUT_FILE);
      const backendPublicPath = join(backendPublicDir, SatelliteDataBuilder.OUTPUT_FILE);
      
      try {
        // Ensure frontend public directory exists
        if (!existsSync(frontendPublicDir)) {
          mkdirSync(frontendPublicDir, { recursive: true });
        }
        writeFileSync(frontendPublicPath, JSON.stringify(database, null, 2));
        console.log(`📁 Copied to frontend public: ${frontendPublicPath}`);
      } catch (error) {
        console.warn(`⚠️ Could not copy to frontend public directory: ${error}`);
      }
      
      try {
        // Ensure backend public directory exists
        if (!existsSync(backendPublicDir)) {
          mkdirSync(backendPublicDir, { recursive: true });
        }
        writeFileSync(backendPublicPath, JSON.stringify(database, null, 2));
        console.log(`📁 Copied to backend public: ${backendPublicPath}`);
      } catch (error) {
        console.warn(`⚠️ Could not copy to backend public directory: ${error}`);
      }
      
      console.log(`✅ Satellite database built successfully!`);
      console.log(`📁 Primary output: ${outputPath}`);
      console.log(`📊 Total satellites: ${database.metadata.totalCount}`);
      console.log(`🛰️ Active satellites: ${database.metadata.activeCount}`);
      console.log(`🏷️ Categories: ${database.metadata.categories.join(', ')}`);
      
    } catch (error) {
      console.error('❌ Failed to build satellite database:', error);
      
      // Check if we have an existing database to fall back to
      try {
        const outputPath = join(SatelliteDataBuilder.OUTPUT_DIR, SatelliteDataBuilder.OUTPUT_FILE);
        if (existsSync(outputPath)) {
          console.warn('⚠️ Using existing satellite database due to build failure');
          
          // Copy existing database to public directories
          try {
            const existingData = JSON.stringify(JSON.parse(readFileSync(outputPath, 'utf-8')), null, 2);
            
            const frontendPublicDir = './apps/frontend/public';
            const backendPublicDir = './apps/backend/public';
            const frontendPublicPath = join(frontendPublicDir, SatelliteDataBuilder.OUTPUT_FILE);
            const backendPublicPath = join(backendPublicDir, SatelliteDataBuilder.OUTPUT_FILE);
            
            if (!existsSync(frontendPublicDir)) mkdirSync(frontendPublicDir, { recursive: true });
            if (!existsSync(backendPublicDir)) mkdirSync(backendPublicDir, { recursive: true });
            
            writeFileSync(frontendPublicPath, existingData);
            writeFileSync(backendPublicPath, existingData);
            console.log('📁 Copied existing database to public directories');
          } catch (copyError) {
            console.warn('⚠️ Could not copy existing database:', copyError);
          }
          
          console.log('ℹ️ Build completed using existing database');
          return;
        }
      } catch (fallbackError) {
        // Ignore fallback errors, we'll fail below
      }
      
      console.error('❌ No existing database available and build failed');
      process.exit(1);
    }
  }
}

// Run the builder if this file is executed directly
if (process.argv[1] === import.meta.url.replace('file://', '')) {
  const builder = new SatelliteDataBuilder();
  builder.build();
}

export { SatelliteDataBuilder }; 