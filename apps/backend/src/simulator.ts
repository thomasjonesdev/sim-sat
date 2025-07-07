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
import { TLE_DATA, DEFAULT_CONFIG, EARTH_RADIUS_KM, SOCKET_EVENTS } from '@sim-sat/shared';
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
import { TLEUpdater } from './tleUpdater';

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
    this.initializeFleet();
  }

  private initializeFleet(): void {
    console.log('🛰️ Initializing satellite fleet...');
    for (const [name, data] of Object.entries(TLE_DATA)) {
      const satellite: SatelliteData = {
        name,
        satrec: null, // Not needed with tle.js
        color: data.color,
        position: { lat: 0, lng: 0, alt: 0 },
        velocity: { x: 0, y: 0, z: 0, magnitude: 0 },
        telemetry: this.generateInitialTelemetry(),
        orbitalParameters: this.getOrbitalParameters(name),
        active: true,
        visible: true
      };
      
      this.satellites.set(name, satellite);
      
      // Initialize with empty orbital path (will be calculated dynamically)
      this.orbitalPaths.set(name, []);
    }
    console.log(`🚀 Fleet initialized: ${this.satellites.size} satellites with dynamic orbital paths`);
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
      const tleData = TLE_DATA[name as keyof typeof TLE_DATA];
      if (!tleData) {
        console.error(`No TLE data found for satellite: ${name}`);
        return;
      }

      const timestampMs = time.getTime();
      
      // Get position using tle.js
      const position = getLatLngObj(tleData.tle, timestampMs);
      
      if (position && typeof position.lat === 'number' && typeof position.lng === 'number') {
        // Get additional satellite info for altitude and velocity
        const satInfo = getSatelliteInfo(
          tleData.tle,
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
      const tleData = TLE_DATA[name as keyof typeof TLE_DATA];
      if (tleData) {
        // Calculate dynamic path centered on current simulation time
        const dynamicPath = this.calculateDynamicOrbitalPath(name, tleData.tle, this.simulationTime);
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
    this.config.timeScale = scale;
    this.broadcastConfig();
  }

  public setUpdateRate(rate: number): void {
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
    const tleData = TLE_DATA[satelliteName as keyof typeof TLE_DATA];
    if (!tleData) return null;

    try {
      const tle = tleData.tle;
      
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