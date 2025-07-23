import { Server } from 'socket.io';
import { 
  SatelliteData, 
  SatelliteTelemetry,
  SatellitePosition,
  Velocity,
  SimulationConfig,
  OrbitalPath,
  ServerToClientEvents,
  ClientToServerEvents,
  SimulationState,
  SunPosition
} from '@sim-sat/shared';
import { TLE_DATA, DEFAULT_CONFIG, EARTH_RADIUS_KM, SOCKET_EVENTS, loadSatelliteDatabase, convertToTLEItems } from '@sim-sat/shared';
import { 
  getLatLngObj, 
  getSatelliteInfo,
  getInclination,
  getRightAscension,
  getEccentricity,
  getPerigee,
  getMeanAnomaly,
  getMeanMotion,
  getEpochTimestamp
} from 'tle.js';
import { TLEUpdater } from './tleUpdater.js';

export class SatelliteSimulator {
  private satellites = new Map<string, SatelliteData>();
  private orbitalPaths = new Map<string, [number, number, number][]>();
  private failures = new Set<string>();
  private simulationTime = new Date();
  private config: SimulationConfig = { ...DEFAULT_CONFIG };
  private telemetryCounter = 0;
  private updateLoop: NodeJS.Timeout | null = null;
  private lastFrameTime = performance.now();
  private lastFreqUpdate = performance.now();
  private lastPathUpdate = performance.now();
  private tleUpdater = new TLEUpdater();

  constructor(private io: Server<ClientToServerEvents, ServerToClientEvents>) {
    this.initializeAsync();
  }
  
  private async initializeAsync(): Promise<void> {
    try {
      await this.initializeTLEManagement();
      this.initializeFleet();
      // Sync satellites with TLE items after initialization
      this.syncSatellitesWithTLEItems();
      
      // Start TLE updates in background (don't block initialization)
      this.startBackgroundTLEUpdates();
      
    } catch (error) {
      console.error('❌ Failed to initialize simulator:', error);
      
      // Fallback to basic initialization with default TLE_DATA
      console.log('🔄 Falling back to default satellite initialization...');
      this.initializeFallbackFleet();
    }
  }
  
  private initializeFallbackFleet(): void {
    console.log('🛰️ Initializing fallback satellite fleet...');
    this.satellites.clear();
    this.orbitalPaths.clear();
    this.tleItems.clear();
    this.activeTLEItems.clear();
    
    // Use hardcoded TLE_DATA as fallback
    for (const [name, data] of Object.entries(TLE_DATA) as [string, any][]) {
      const id = this.generateId(name);
      const epoch = this.extractEpochFromTLE(data.tle);
      
      const tleItem = {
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
      
      const satellite: SatelliteData = {
        name,
        satrec: null,
        color: data.color,
        position: { lat: 0, lng: 0, alt: 0 },
        velocity: { x: 0, y: 0, z: 0, magnitude: 0 },
        telemetry: this.generateInitialTelemetry(),
        orbitalParameters: this.getOrbitalParameters(name),
        active: true,
        visible: true
      };
      
      this.satellites.set(name, satellite);
      this.orbitalPaths.set(name, []);
    }
    console.log(`🚀 Fallback fleet initialized: ${this.satellites.size} satellites`);
  }
  
  private startBackgroundTLEUpdates(): void {
    // Run TLE updates in background without blocking
    setTimeout(async () => {
      try {
        console.log('🔄 Starting background TLE updates...');
        const success = await this.tleUpdater.updateAllTLEs();
        if (success) {
          console.log('✅ Background TLE updates completed successfully');
        } else {
          console.log('⚠️ Some background TLE updates failed (this is normal)');
        }
      } catch (error) {
        console.log('⚠️ Background TLE updates failed (this is normal):', error);
      }
    }, 5000); // Wait 5 seconds after initialization
  }

  private initializeFleet(): void {
    console.log('🛰️ Initializing satellite fleet from loaded TLE database...');
    
    // Clear existing satellites
    this.satellites.clear();
    this.orbitalPaths.clear();
    
    // Initialize satellites from loaded TLE items (not hardcoded TLE_DATA)
    for (const [id, tleItem] of this.tleItems.entries()) {
      if (tleItem.isActive) {
        const satellite: SatelliteData = {
          name: tleItem.name,
          satrec: null,
          color: tleItem.color,
          position: { lat: 0, lng: 0, alt: 0 },
          velocity: { x: 0, y: 0, z: 0, magnitude: 0 },
          telemetry: this.generateInitialTelemetry(),
          orbitalParameters: this.getOrbitalParameters(tleItem.name),
          active: true,
          visible: true
        };
        
        this.satellites.set(tleItem.name, satellite);
        
        // Initialize with empty orbital path (will be calculated dynamically)
        this.orbitalPaths.set(tleItem.name, []);
      }
    }
    console.log(`🚀 Fleet initialized: ${this.satellites.size} active satellites from ${this.tleItems.size} total satellites with dynamic orbital paths`);
  }

  private calculateDynamicOrbitalPath(satelliteName: string, tle: string, currentTime: Date): [number, number, number][] {
    const path: [number, number, number][] = [];
    
    try {
      // Get orbital parameters to calculate proper time coverage
      const orbitalParams = this.getOrbitalParameters(satelliteName, currentTime);
      if (!orbitalParams) {
        console.error(`No orbital parameters found for ${satelliteName}`);
        return path;
      }
      
      // Calculate total time to cover based on number of orbits
      const totalMinutes = orbitalParams.period * this.config.orbitalPathOrbits;
      const timeStepMinutes = this.config.orbitalPathResolution;
      
      // Calculate how many points we need
      const totalPoints = Math.ceil(totalMinutes / timeStepMinutes);
      
      // Center the path around current position
      const pointsBehind = Math.floor(totalPoints / 2);
      const pointsAhead = totalPoints - pointsBehind - 1; // -1 for current position
      
      console.log(`Calculating orbital path for ${satelliteName}: ${this.config.orbitalPathOrbits} orbit(s), ${orbitalParams.period.toFixed(1)} min period, ${totalMinutes.toFixed(1)} min total, ${totalPoints} points`);
      
      const currentTimestamp = currentTime.getTime();
      
      // Calculate points behind current position
      for (let i = pointsBehind; i > 0; i--) {
        const timeOffset = -i * timeStepMinutes * 60 * 1000; // negative for past
        const timestamp = currentTimestamp + timeOffset;
        
        const position = this.calculatePositionAtTime(tle, timestamp);
        if (position) {
          path.push(position);
        }
      }
      
      // Add current position
      const currentPosition = this.calculatePositionAtTime(tle, currentTimestamp);
      if (currentPosition) {
        path.push(currentPosition);
      }
      
      // Calculate points ahead of current position
      for (let i = 1; i <= pointsAhead; i++) {
        const timeOffset = i * timeStepMinutes * 60 * 1000; // positive for future
        const timestamp = currentTimestamp + timeOffset;
        
        const position = this.calculatePositionAtTime(tle, timestamp);
        if (position) {
          path.push(position);
        }
      }
      
      console.log(`Calculated dynamic orbital path for ${satelliteName}: ${path.length} points (${pointsBehind} behind, 1 current, ${pointsAhead} ahead) - ${totalMinutes.toFixed(1)} minute window`);
      
    } catch (error) {
      console.error(`Error calculating dynamic orbital path for ${satelliteName}:`, error);
    }
    
    return path;
  }

  private calculatePositionAtTime(tle: string, timestamp: number): [number, number, number] | null {
    try {
      const position = getLatLngObj(tle, timestamp);
      
      if (position && typeof position.lat === 'number' && typeof position.lng === 'number') {
        // Get satellite info for altitude
        const satInfo = getSatelliteInfo(tle, timestamp, 0, 0, 0);
        const altitude = satInfo.height / EARTH_RADIUS_KM; // Convert to globe radius units
        
        return [position.lat, position.lng, altitude];
      }
    } catch (error) {
      // Silently handle errors for individual points
    }
    
    return null;
  }

  private calculateSunPosition(date: Date): SunPosition {
    // Convert to Julian day number
    const jd = this.dateToJulianDay(date);
    
    // Days since J2000.0
    const n = jd - 2451545.0;
    
    // Mean longitude of the Sun (degrees)
    const L = (280.460 + 0.9856474 * n) % 360;
    
    // Mean anomaly of the Sun (degrees)
    const g = ((357.528 + 0.9856003 * n) % 360) * Math.PI / 180;
    
    // Ecliptic longitude of the Sun (degrees)
    const lambda = (L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * Math.PI / 180;
    
    // Ecliptic obliquity (degrees)
    const epsilon = (23.439 - 0.0000004 * n) * Math.PI / 180;
    
    // Right ascension (radians)
    const alpha = Math.atan2(Math.cos(epsilon) * Math.sin(lambda), Math.cos(lambda));
    
    // Declination (radians)
    const delta = Math.asin(Math.sin(epsilon) * Math.sin(lambda));
    
    // Greenwich Mean Sidereal Time (hours)
    const gmst = (6.697375 + 0.0657098242 * n + date.getUTCHours() + 
                  date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600) % 24;
    
    // Sun's hour angle
    const H = (gmst * 15 * Math.PI / 180) - alpha;
    
    // Sun's geographical longitude (degrees)
    const lng = (-H * 180 / Math.PI) % 360;
    const sunLng = lng > 180 ? lng - 360 : lng < -180 ? lng + 360 : lng;
    
    // Sun's geographical latitude (degrees) - same as declination
    const sunLat = delta * 180 / Math.PI;
    
    return {
      lat: sunLat,
      lng: sunLng,
      declination: delta * 180 / Math.PI,
      rightAscension: alpha * 180 / Math.PI
    };
  }

  private dateToJulianDay(date: Date): number {
    const a = Math.floor((14 - (date.getUTCMonth() + 1)) / 12);
    const y = date.getUTCFullYear() + 4800 - a;
    const m = (date.getUTCMonth() + 1) + 12 * a - 3;
    
    return date.getUTCDate() + Math.floor((153 * m + 2) / 5) + 365 * y + 
           Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045 +
           (date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600) / 24;
  }

  private generateInitialTelemetry(): SatelliteTelemetry {
    return {
      attitude: { roll: 0, pitch: 0, yaw: 0, rate: 0 },
      power: { battery: 85, solar: 150, voltage: 28.5, draw: 120 },
      thermal: { core: 22, solar: 35, battery: 28 },
      communications: { signal: 95, dataRate: 2048, packetLoss: 0.1 }
    };
  }

  private updateSimulation(): void {
    if (!this.config.isRunning) return;

    const now = performance.now();
    const deltaTime = (now - this.lastFrameTime) * this.config.timeScale;
    this.simulationTime = new Date(this.simulationTime.getTime() + deltaTime);
    this.lastFrameTime = now;

    // Update all satellites
    for (const [name, sat] of this.satellites) {
      this.updateSatellitePosition(name, sat, this.simulationTime);
      this.updateSatelliteTelemetry(sat);
    }

    this.telemetryCounter++;
    this.emitTelemetryUpdate();
    this.emitFrequencyUpdate();
    
    // Update orbital paths - frequency scales with time scale for smooth tracking
    const pathUpdateInterval = Math.max(1000, 5000 / this.config.timeScale); // Faster updates at higher time scales
    if (now - this.lastPathUpdate >= pathUpdateInterval) {
      this.updateDynamicOrbitalPaths();
      this.lastPathUpdate = now;
    }
  }

  private updateSatellitePosition(name: string, sat: SatelliteData, time: Date): void {
    try {
      // Find TLE data from TLE items instead of hardcoded TLE_DATA
      const tleItem = Array.from(this.tleItems.values()).find(item => item.name === name);
      if (!tleItem) {
        console.error(`No TLE data found for satellite: ${name}`);
        return;
      }

      const timestampMs = time.getTime();
      
      // Get position using tle.js
      const position = getLatLngObj(tleItem.tle, timestampMs);
      
      if (position && typeof position.lat === 'number' && typeof position.lng === 'number') {
        // Get additional satellite info for altitude and velocity
        const satInfo = getSatelliteInfo(
          tleItem.tle,
          timestampMs,
          0, // observer lat (not relevant for this calculation)
          0, // observer lng
          0  // observer elevation
        );

        sat.position = {
          lat: position.lat,
          lng: position.lng,
          alt: satInfo.height / EARTH_RADIUS_KM // Convert to globe radius units
        };

        // Calculate velocity components (approximation)
        const velocity = satInfo.velocity; // km/s
        sat.velocity = {
          x: velocity * Math.cos(position.lat * Math.PI / 180),
          y: velocity * Math.sin(position.lat * Math.PI / 180),
          z: 0, // Simplified
          magnitude: velocity
        };
      } else {
        console.error(`Invalid position calculation for ${name}:`, position);
      }
    } catch (error) {
      console.error(`Error updating position for ${name}:`, error);
    }
  }

  private updateSatelliteTelemetry(sat: SatelliteData): void {
    const telemetry = sat.telemetry;
    const time = this.simulationTime.getTime();

    // Simulate attitude changes
    telemetry.attitude.roll += (Math.random() - 0.5) * 0.1;
    telemetry.attitude.pitch += (Math.random() - 0.5) * 0.1;
    telemetry.attitude.yaw += (Math.random() - 0.5) * 0.1;
    telemetry.attitude.rate = Math.sqrt(
      telemetry.attitude.roll * telemetry.attitude.roll +
      telemetry.attitude.pitch * telemetry.attitude.pitch +
      telemetry.attitude.yaw * telemetry.attitude.yaw
    );

    // Solar power simulation based on position
    const sunAngle = Math.sin((time / 10000) % (2 * Math.PI));
    const inSunlight = sunAngle > 0;
    telemetry.power.solar = inSunlight ? 
      Math.max(0, 200 + sunAngle * 100 + (Math.random() - 0.5) * 20) : 0;

    // Battery management
    if (inSunlight && telemetry.power.battery < 100) {
      telemetry.power.battery += 0.05;
    } else if (!inSunlight) {
      telemetry.power.battery -= 0.02;
    }
    telemetry.power.battery = Math.max(0, Math.min(100, telemetry.power.battery));

    // Power draw variations
    telemetry.power.draw = 150 + (Math.random() - 0.5) * 30;
    telemetry.power.voltage = 28.0 + (Math.random() - 0.5) * 2;

    // Thermal simulation
    telemetry.thermal.core = 20 + (inSunlight ? 15 : -5) + (Math.random() - 0.5) * 5;
    telemetry.thermal.solar = inSunlight ? 
      40 + (Math.random() - 0.5) * 10 : 
      -10 + (Math.random() - 0.5) * 5;
    telemetry.thermal.battery = 25 + (telemetry.power.battery / 100) * 10 + (Math.random() - 0.5) * 3;

    // Communications simulation
    const altitude = sat.position.alt * EARTH_RADIUS_KM; // Convert back to km
    const signalStrength = Math.min(100, Math.max(0, 95 - (altitude - 400) * 0.01));
    telemetry.communications.signal = signalStrength + (Math.random() - 0.5) * 5;
    telemetry.communications.dataRate = Math.floor(2048 * (signalStrength / 100)) + Math.random() * 100;
    telemetry.communications.packetLoss = Math.max(0, (100 - signalStrength) * 0.01 + Math.random() * 0.1);

    // Apply failures
    this.applyFailures(sat);
  }

  private applyFailures(sat: SatelliteData): void {
    if (this.failures.has('power')) {
      sat.telemetry.power.battery *= 0.99;
      sat.telemetry.power.voltage *= 0.95;
    }
    if (this.failures.has('thermal')) {
      sat.telemetry.thermal.core += 2;
      sat.telemetry.thermal.battery += 1;
    }
    if (this.failures.has('comm')) {
      sat.telemetry.communications.signal *= 0.8;
      sat.telemetry.communications.packetLoss += 1;
    }
  }

  private updateDynamicOrbitalPaths(): void {
    console.log('🔄 Updating dynamic orbital paths...');
    
    for (const [name, satellite] of this.satellites) {
      // Find TLE data from TLE items instead of hardcoded TLE_DATA
      const tleItem = Array.from(this.tleItems.values()).find(item => item.name === name);
      if (tleItem) {
        // Calculate dynamic path centered on current simulation time
        const dynamicPath = this.calculateDynamicOrbitalPath(name, tleItem.tle, this.simulationTime);
        this.orbitalPaths.set(name, dynamicPath);
      }
    }
    
    // Emit updated orbital paths
    this.emitOrbitalPaths();
  }

  private emitTelemetryUpdate(): void {
    if (!this.io) return;
    
    const satellites = Array.from(this.satellites.values()).map(sat => ({
      name: sat.name,
      position: sat.position,
      velocity: sat.velocity,
      telemetry: sat.telemetry,
      orbitalParameters: this.getOrbitalParameters(sat.name, this.simulationTime),
      active: sat.active,
      visible: sat.visible,
      color: sat.color
    }));

    const sunPosition = this.calculateSunPosition(this.simulationTime);

    // Only send satellites - orbital paths are sent separately
    this.io.emit(SOCKET_EVENTS.TELEMETRY_UPDATE, {
      satellites,
      simulationTime: this.simulationTime,
      sunPosition
    });
  }

  private emitOrbitalPaths(): void {
    if (!this.io) return;
    
    const orbitalPaths: OrbitalPath[] = Array.from(this.orbitalPaths.entries())
      .filter(([name, path]) => path.length > 1)
      .map(([name, path]) => ({
        name,
        coords: path,
        color: this.satellites.get(name)!.color
      }));

    console.log(`🛰️ Emitting dynamic orbital paths: ${orbitalPaths.length} satellites`);
    orbitalPaths.forEach(path => {
      console.log(`  - ${path.name}: ${path.coords.length} points (dynamic segment)`);
    });

    this.io.emit(SOCKET_EVENTS.ORBITAL_PATHS_UPDATE, {
      orbitalPaths
    });
  }

  private emitFrequencyUpdate(): void {
    if (!this.io) return;
    
    const now = performance.now();
    
    if (now - this.lastFreqUpdate >= 1000) {
      const actualFreq = this.telemetryCounter;
      this.io.emit(SOCKET_EVENTS.FREQUENCY_UPDATE, {
        actualFreq,
        dataPoints: this.telemetryCounter * this.satellites.size,
        simTime: this.simulationTime.toISOString().substr(11, 8)
      });
      
      this.telemetryCounter = 0;
      this.lastFreqUpdate = now;
    }
  }

  private restartUpdateLoop(): void {
    if (this.updateLoop) {
      clearInterval(this.updateLoop);
    }
    this.updateLoop = setInterval(() => this.updateSimulation(), 1000 / this.config.updateRate);
  }

  // Public API methods
  public start(): void {
    this.config.isRunning = true; // Set isRunning to true when starting
    this.restartUpdateLoop();
    // Calculate initial dynamic orbital paths
    this.updateDynamicOrbitalPaths();
    
    // Start automatic TLE updates
    this.tleUpdater.startAutoUpdates();
    
    // Check current TLE ages
    this.tleUpdater.checkTLEAges();
    this.broadcastConfig(); // Broadcast the configuration change
    
    console.log('Satellite simulator started with dynamic orbital paths and TLE auto-updates');
  }

  public stop(): void {
    if (this.updateLoop) {
      clearInterval(this.updateLoop);
      this.updateLoop = null;
    }
    this.config.isRunning = false; // Actually update the isRunning state
    this.tleUpdater.stopAutoUpdates();
    this.broadcastConfig(); // Broadcast the configuration change
    console.log('🛑 Satellite simulator stopped');
  }

  public isRunning(): boolean {
    return this.config.isRunning;
  }

  public getState(): SimulationState {
    return {
      simulationTime: this.simulationTime,
      config: this.config,
      satellites: this.satellites,
      orbitalPaths: this.orbitalPaths,
      failures: this.failures,
      telemetryCounter: this.telemetryCounter
    };
  }

  public setTimeScale(scale: number): void {
    // Validate input - must be positive and finite
    if (typeof scale !== 'number' || !isFinite(scale) || scale <= 0) {
      console.warn(`Invalid time scale value: ${scale}. Using current value: ${this.config.timeScale}`);
      return;
    }
    this.config.timeScale = scale;
    this.broadcastConfig();
  }

  public setUpdateRate(rate: number): void {
    // Validate input - must be positive and finite
    if (typeof rate !== 'number' || !isFinite(rate) || rate <= 0) {
      console.warn(`Invalid update rate value: ${rate}. Using current value: ${this.config.updateRate}`);
      return;
    }
    this.config.updateRate = rate;
    this.restartUpdateLoop();
    this.broadcastConfig();
  }

  public toggleSimulation(): void {
    this.config.isRunning = !this.config.isRunning;
    this.broadcastConfig();
  }

  public resetSimulation(): void {
    this.simulationTime = new Date();
    this.telemetryCounter = 0; // Reset telemetry counter
    this.config.selectedSatellite = null; // Reset selected satellite
    this.orbitalPaths.forEach(path => path.length = 0);
    this.failures.clear();
    this.satellites.forEach((sat) => {
      sat.telemetry = this.generateInitialTelemetry();
    });
    this.broadcastConfig();
  }

  public selectSatellite(name: string): void {
    if (this.satellites.has(name)) {
      this.config.selectedSatellite = name;
      this.broadcastConfig();
    }
  }

  public toggleRealTime(): void {
    this.simulationTime = new Date();
    this.broadcastConfig();
  }

  public setFollowMode(follow: boolean): void {
    this.config.isFollowing = follow;
    this.broadcastConfig();
  }

  public setShowPaths(show: boolean): void {
    this.config.showPaths = show;
    // Always emit current orbital paths when toggled (frontend will handle show/hide)
    this.emitOrbitalPaths();
    this.broadcastConfig();
  }

  public setOrbitalPathOrbits(orbits: number): void {
    // Clamp orbits to valid range (1-3)
    this.config.orbitalPathOrbits = Math.max(1, Math.min(3, orbits));
    console.log(`🛰️ Orbital path orbits set to: ${this.config.orbitalPathOrbits}`);
    // Recalculate paths with new orbit count
    this.updateDynamicOrbitalPaths();
    this.broadcastConfig();
  }

  public setOrbitalPathResolution(resolution: number): void {
    // Clamp resolution to reasonable range (0.5-10 minutes)
    this.config.orbitalPathResolution = Math.max(0.5, Math.min(10, resolution));
    console.log(`🛰️ Orbital path resolution set to: ${this.config.orbitalPathResolution} minutes`);
    // Recalculate paths with new resolution
    this.updateDynamicOrbitalPaths();
    this.broadcastConfig();
  }

  public injectFailure(type: string): void {
    this.failures.add(type);
    this.broadcastConfig();
  }

  public removeFailure(type: string): void {
    this.failures.delete(type);
    this.broadcastConfig();
  }

  public setSatelliteVisibility(name: string, visible: boolean): void {
    const satellite = this.satellites.get(name);
    if (satellite) {
      satellite.visible = visible;
      console.log(`🔘 Satellite ${name} visibility set to: ${visible}`);
      // Emit telemetry update to propagate visibility change immediately
      this.emitTelemetryUpdate();
    }
  }

  public getTLEAge(satelliteName: string): number | null {
    return this.tleUpdater.getTLEAge(satelliteName);
  }

  public async updateTLEs(): Promise<boolean> {
    console.log('🔄 Manual TLE update requested');
    const success = await this.tleUpdater.updateAllTLEs();
    if (success) {
      // Reinitialize satellites with new TLE data
      this.initializeFleet();
      console.log('✅ TLE update completed, fleet reinitialized');
    }
    return success;
  }

  public checkTLEAges(): void {
    this.tleUpdater.checkTLEAges();
  }

  // Add missing methods that tests expect
  public getConfig(): SimulationConfig {
    return this.config;
  }

  public getSatellites(): Map<string, SatelliteData> {
    return this.satellites;
  }

  public getFailures(): Set<string> {
    return this.failures;
  }

  // TLE Management System
  private tleItems: Map<string, any> = new Map();
  private activeTLEItems: Set<string> = new Set();

  private async initializeTLEManagement(): Promise<void> {
    try {
      console.log('🛰️ Loading full satellite database for backend...');
      const database = await loadSatelliteDatabase();
      const satellites = convertToTLEItems(database.satellites);
      
      console.log(`📡 Backend loaded ${satellites.length} satellites from database`);
      
      // Convert to TLE items format for backend
      for (const satellite of satellites) {
        const tleItem = {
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
        const defaultNames = ['ISS (ZARYA)', 'NOAA-18', 'COSMOS-2543'];
        for (const [id, item] of this.tleItems.entries()) {
          if (defaultNames.includes(item.name)) {
            item.isActive = true;
            this.activeTLEItems.add(id);
          }
        }
      }
      
      console.log(`🚀 Backend TLE management initialized: ${this.tleItems.size} total satellites, ${this.activeTLEItems.size} active`);
      
    } catch (error) {
      console.error('❌ Failed to load satellite database, falling back to default TLE_DATA:', error);
      
      // Fallback to default TLE data
      for (const [name, data] of Object.entries(TLE_DATA) as [string, any][]) {
        const id = this.generateId(name);
        const epoch = this.extractEpochFromTLE(data.tle);
        
        const tleItem = {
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
  }

  private generateId(name: string): string {
    return name.toLowerCase().replace(/[^a-z0-9]/g, '-');
  }

  private extractEpochFromTLE(tle: string): number {
    try {
      const lines = tle.split('\n');
      const line1 = lines.find(line => line.startsWith('1 '));
      if (!line1) return 0;

      const epochStr = line1.substring(18, 32).trim();
      const year = parseInt(epochStr.substring(0, 2));
      const dayOfYear = parseFloat(epochStr.substring(2));

      const fullYear = year < 57 ? 2000 + year : 1900 + year;
      const epochDate = new Date(fullYear, 0, 1);
      epochDate.setTime(epochDate.getTime() + (dayOfYear - 1) * 24 * 60 * 60 * 1000);

      return epochDate.getTime();
    } catch {
      return 0;
    }
  }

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

  private getCategoryFromName(name: string): string {
    if (name.includes('ISS')) return 'stations';
    if (name.includes('NOAA')) return 'weather';
    if (name.includes('STARLINK')) return 'starlink';
    if (name.includes('COSMOS')) return 'navigation';
    return 'other';
  }

  private getDescriptionFromName(name: string): string {
    if (name.includes('ISS')) return 'International Space Station';
    if (name.includes('NOAA')) return 'Weather satellite';
    if (name.includes('STARLINK')) return 'Starlink constellation satellite';
    if (name.includes('COSMOS')) return 'GLONASS navigation satellite';
    return 'Satellite';
  }

  public createTLE(data: any): { success: boolean; errors?: string[] } {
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

      const tleItem = {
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
      console.log(`✅ TLE created: ${data.name}`);
      
      return { success: true };
    } catch (error) {
      console.error('❌ TLE creation error:', error);
      return { success: false, errors: [error instanceof Error ? error.message : 'Unknown error'] };
    }
  }

  public updateTLE(data: any): { success: boolean; errors?: string[] } {
    try {
      if (!this.tleItems.has(data.id)) {
        return { success: false, errors: ['TLE not found'] };
      }

      const existingItem = this.tleItems.get(data.id);
      
      // If TLE data is being updated, validate it
      if (data.tle && data.tle !== existingItem.tle) {
        const validation = this.validateTLE(data.tle);
        if (!validation.isValid) {
          return { success: false, errors: validation.errors };
        }
      }

      const updatedItem = {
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
      console.log(`✅ TLE updated: ${updatedItem.name}`);
      
      return { success: true };
    } catch (error) {
      console.error('❌ TLE update error:', error);
      return { success: false, errors: [error instanceof Error ? error.message : 'Unknown error'] };
    }
  }

  public deleteTLE(id: string): void {
    const item = this.tleItems.get(id);
    if (!item) {
      console.warn(`⚠️ TLE not found for deletion: ${id}`);
      return;
    }

    // Don't allow deletion of default TLEs
    if (item.isDefault) {
      console.warn(`⚠️ Cannot delete default TLE: ${item.name}`);
      return;
    }

    this.tleItems.delete(id);
    this.activeTLEItems.delete(id);
    console.log(`✅ TLE deleted: ${item.name}`);
  }

  public toggleTLEActive(id: string, isActive: boolean): void {
    const item = this.tleItems.get(id);
    if (!item) {
      console.warn(`⚠️ TLE not found for toggle: ${id}`);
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
    
    // Synchronize the main satellites Map with updated TLE items
    this.syncSatellitesWithTLEItems();
    
    console.log(`✅ TLE ${isActive ? 'activated' : 'deactivated'}: ${item.name}`);
  }

  public validateTLE(tle: string): any {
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

  public getTLEItems(): any[] {
    return Array.from(this.tleItems.values());
  }

  public getActiveTLEItems(): string[] {
    return Array.from(this.activeTLEItems);
  }

  public syncActiveTLEs(activeItems: string[]): void {
    this.activeTLEItems.clear();
    
    for (const id of activeItems) {
      if (this.tleItems.has(id)) {
        this.activeTLEItems.add(id);
        const item = this.tleItems.get(id);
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

    // Synchronize the main satellites Map with active TLE items
    this.syncSatellitesWithTLEItems();

    console.log(`✅ TLE sync completed: ${activeItems.length} active items`);
  }

  /**
   * Synchronize the main satellites Map with active TLE items
   */
  private syncSatellitesWithTLEItems(): void {
    // Clear current satellites
    this.satellites.clear();
    this.orbitalPaths.clear();
    
    // Add all active TLE items as satellites
    for (const [id, tleItem] of this.tleItems.entries()) {
      if (tleItem.isActive) {
        const satellite: SatelliteData = {
          name: tleItem.name,
          satrec: null, // Not needed with tle.js
          color: tleItem.color,
          position: { lat: 0, lng: 0, alt: 0 },
          velocity: { x: 0, y: 0, z: 0, magnitude: 0 },
          telemetry: this.generateInitialTelemetry(),
          orbitalParameters: this.getOrbitalParameters(tleItem.name),
          active: true,
          visible: true
        };
        
        this.satellites.set(tleItem.name, satellite);
        this.orbitalPaths.set(tleItem.name, []);
      }
    }
    
    console.log(`🔄 Satellites synchronized: ${this.satellites.size} active satellites`);
  }

  public getCelestrakCategories(): any[] {
    // Return some basic categories for now
    return [
      { name: 'Space Stations', group: 'stations', description: 'International Space Station and other stations', count: 1 },
      { name: 'Weather Satellites', group: 'weather', description: 'NOAA and other weather satellites', count: 5 },
      { name: 'Starlink', group: 'starlink', description: 'SpaceX Starlink constellation', count: 100 },
      { name: 'Navigation', group: 'navigation', description: 'GPS, GLONASS, Galileo satellites', count: 50 },
      { name: 'Earth Observation', group: 'earth-observation', description: 'Earth monitoring satellites', count: 25 }
    ];
  }

  public setOrbitalPaths(show: boolean): void {
    this.setShowPaths(show);
  }

  private broadcastConfig(): void {
    if (this.io) {
      this.io.emit(SOCKET_EVENTS.SIMULATION_STATE, {
        config: this.config,
        failures: Array.from(this.failures) // Convert Set to Array for serialization
      });
    }
  }

  public sendInitialDataToClient(socket: any): void {
    console.log(`📡 Sending initial data to client ${socket.id}`);
    
    // Send current satellite positions
    const satellites = Array.from(this.satellites.values()).map(sat => ({
      name: sat.name,
      position: sat.position,
      velocity: sat.velocity,
      telemetry: sat.telemetry,
      orbitalParameters: this.getOrbitalParameters(sat.name, this.simulationTime),
      active: sat.active,
      visible: sat.visible,
      color: sat.color
    }));

    const sunPosition = this.calculateSunPosition(this.simulationTime);

    socket.emit(SOCKET_EVENTS.TELEMETRY_UPDATE, {
      satellites,
      simulationTime: this.simulationTime,
      sunPosition
    });

    // Send orbital paths
    const orbitalPaths: OrbitalPath[] = Array.from(this.orbitalPaths.entries())
      .filter(([name, path]) => path.length > 1)
      .map(([name, path]) => ({
        name,
        coords: path,
        color: this.satellites.get(name)!.color
      }));

    socket.emit(SOCKET_EVENTS.ORBITAL_PATHS_UPDATE, {
      orbitalPaths
    });

    console.log(`✅ Sent initial data to client: ${satellites.length} satellites, ${orbitalPaths.length} orbital paths`);
  }

  // Comprehensive orbital parameters calculation using tle.js
  public getOrbitalParameters(satelliteName: string, currentTime?: Date): any {
    // Find TLE data from TLE items instead of hardcoded TLE_DATA
    const tleItem = Array.from(this.tleItems.values()).find(item => item.name === satelliteName);
    let tle: string;
    
    if (!tleItem) {
      // Fallback to hardcoded TLE_DATA for backward compatibility
      const tleData = TLE_DATA[satelliteName as keyof typeof TLE_DATA];
      if (!tleData) return null;
      tle = tleData.tle;
    } else {
      tle = tleItem.tle;
    }

    try {
      
      // Basic Keplerian Elements from TLE
      const inclination = getInclination(tle);
      const rightAscension = getRightAscension(tle);
      const eccentricity = getEccentricity(tle);
      const argumentOfPerigee = getPerigee(tle); // Argument of perigee
      const meanAnomalyAtEpoch = getMeanAnomaly(tle);
      const meanMotion = getMeanMotion(tle); // revolutions per day
      const epoch = getEpochTimestamp(tle);
      
      // Calculate derived orbital parameters
      const mu = 398600.4418; // Earth's gravitational parameter (km³/s²)
      const meanMotionRadPerSec = (meanMotion * 2 * Math.PI) / 86400; // rad/s
      const semiMajorAxis = Math.pow(mu / (meanMotionRadPerSec * meanMotionRadPerSec), 1/3); // km
      const period = (2 * Math.PI) / meanMotionRadPerSec / 60; // minutes
      
      // Calculate apogee and perigee
      const apogee = semiMajorAxis * (1 + eccentricity) - EARTH_RADIUS_KM; // km above Earth
      const perigee = semiMajorAxis * (1 - eccentricity) - EARTH_RADIUS_KM; // km above Earth
      
      // Calculate current anomaly angles if time is provided
      let trueAnomaly = 0;
      let eccentricAnomaly = 0;
      let meanAnomalyCurrent = meanAnomalyAtEpoch;
      
      if (currentTime) {
        const timeFromEpoch = (currentTime.getTime() - epoch) / 1000; // seconds
        const meanMotionChange = meanMotionRadPerSec * timeFromEpoch; // radians
        meanAnomalyCurrent = (meanAnomalyAtEpoch * Math.PI / 180 + meanMotionChange) % (2 * Math.PI);
        
        // Solve Kepler's equation for eccentric anomaly (iterative method)
        eccentricAnomaly = meanAnomalyCurrent; // Initial guess
        for (let i = 0; i < 10; i++) {
          const nextE = meanAnomalyCurrent + eccentricity * Math.sin(eccentricAnomaly);
          if (Math.abs(nextE - eccentricAnomaly) < 1e-12) break;
          eccentricAnomaly = nextE;
        }
        
        // Calculate true anomaly from eccentric anomaly
        trueAnomaly = 2 * Math.atan2(
          Math.sqrt(1 + eccentricity) * Math.sin(eccentricAnomaly / 2),
          Math.sqrt(1 - eccentricity) * Math.cos(eccentricAnomaly / 2)
        );
        
        // Convert to degrees
        meanAnomalyCurrent = meanAnomalyCurrent * 180 / Math.PI;
        eccentricAnomaly = eccentricAnomaly * 180 / Math.PI;
        trueAnomaly = trueAnomaly * 180 / Math.PI;
      }

      return {
        // TLE Data
        tle: tle,
        epoch: epoch,
        
        // Keplerian Elements
        inclination: inclination, // degrees
        rightAscension: rightAscension, // degrees
        eccentricity: eccentricity, // dimensionless
        argumentOfPerigee: argumentOfPerigee, // degrees
        meanAnomaly: meanAnomalyAtEpoch, // degrees at epoch
        meanMotion: meanMotion, // revolutions per day
        
        // Computed Parameters
        semiMajorAxis: semiMajorAxis, // km
        period: period, // minutes
        apogee: apogee, // km (apostasis for Earth orbit)
        perigee: perigee, // km (peristasis for Earth orbit)
        
        // Current Anomaly Angles (if time provided)
        trueAnomaly: trueAnomaly, // degrees
        eccentricAnomaly: eccentricAnomaly, // degrees  
        meanAnomalyCurrent: meanAnomalyCurrent // degrees (updated from current time)
      };
    } catch (error) {
      console.error(`Error getting orbital parameters for ${satelliteName}:`, error);
      return null;
    }
  }
} 