import { Server } from 'socket.io';
import { 
  SatelliteData, 
  SimulationConfig,
  SimulationState,
  ServerToClientEvents,
  ClientToServerEvents,
  DEFAULT_CONFIG
} from '@sim-sat/shared';
import { TLEUpdater } from '../tleUpdater.js';


import { TLEManager, TLEItem } from './TLEManager.js';
import { 
  updateSatellitePosition,
  calculateDynamicOrbitalPath,
  calculateSunPosition,
  getOrbitalParameters,
  type OrbitalParameters 
} from './PositionCalculator.js';
import { TelemetryGenerator } from './TelemetryGenerator.js';
import { 
  SocketManager, 
  TelemetryUpdateData, 
  OrbitalPathsUpdateData, 
  SimulationStateData 
} from './SocketManager.js';

/**
 * SatelliteSimulator - Main coordinator for the satellite simulation system
 * 
 * This is the main orchestrator that brings together all the simulation components:
 * - TLEManager: Manages satellite catalog and TLE data
 * - PositionCalculator: Handles orbital mechanics and position calculations
 * - TelemetryGenerator: Simulates realistic satellite telemetry
 * - SocketManager: Manages WebSocket communication with clients
 * - TLEUpdater: Handles automatic TLE updates from external sources
 * 
 * Architecture Overview:
 * 
 *   ┌─────────────────┐
 *   │ TLEManager      │ ──── Manages satellite catalog
 *   └─────────────────┘
 *           │
 *           ▼
 *   ┌─────────────────┐
 *   │PositionCalc     │ ──── Computes positions & orbits
 *   └─────────────────┘
 *           │
 *           ▼
 *   ┌─────────────────┐
 *   │TelemetryGen     │ ──── Simulates telemetry data
 *   └─────────────────┘
 *           │
 *           ▼
 *   ┌─────────────────┐
 *   │SocketManager    │ ──── Broadcasts to clients
 *   └─────────────────┘
 * 
 * The simulator runs a continuous update loop that:
 * 1. Updates satellite positions using orbital mechanics
 * 2. Generates realistic telemetry for each satellite
 * 3. Broadcasts updates to connected clients
 * 4. Manages orbital path calculations
 * 5. Handles configuration changes and failures
 */

export class SatelliteSimulator {
  // Core simulation state
  private satellites = new Map<string, SatelliteData>();
  private orbitalPaths = new Map<string, [number, number, number][]>();
  private failures = new Set<string>();
  private simulationTime = new Date();
  private config: SimulationConfig = { ...DEFAULT_CONFIG };
  
  // Update loop management
  private updateLoop: NodeJS.Timeout | null = null;
  private lastFrameTime = performance.now();
  private lastPathUpdate = performance.now();
  
  // Component instances
  private tleManager = new TLEManager();
  private telemetryGenerator = new TelemetryGenerator();
  private socketManager: SocketManager;
  private tleUpdater = new TLEUpdater();

  constructor(io: Server<ClientToServerEvents, ServerToClientEvents>) {
    this.socketManager = new SocketManager(io);
    this.initializeAsync();
  }

  /**
   * Initialize the simulator asynchronously
   * This sets up all components and starts the simulation
   */
  private async initializeAsync(): Promise<void> {
    try {
      console.log('Initializing Satellite Simulator...');
      
      // Initialize TLE management first
      await this.tleManager.initialize();
      console.log('TLE Manager initialized');
      
      // Initialize the satellite fleet
      this.initializeFleet();
      console.log('Satellite fleet initialized');
      
      // Start background TLE updates (non-blocking)
      this.startBackgroundTLEUpdates();
      console.log('Background TLE updates started');
      
      console.log('Satellite Simulator initialization complete!');
      
    } catch (error) {
      console.error('Failed to initialize simulator:', error);
      
      // Fallback to basic initialization
      console.log('Attempting fallback initialization...');
      this.initializeFallbackFleet();
    }
  }

  /**
   * Initialize the satellite fleet from active TLE items
   */
  private initializeFleet(): void {
    console.log('Initializing satellite fleet from TLE database...');
    
    // Clear existing satellites
    this.satellites.clear();
    this.orbitalPaths.clear();
    
    // Get active TLE items from the TLE manager
    const tleItems = this.tleManager.getTLEItems();
    const activeTLEIds = this.tleManager.getActiveTLEItems();
    
    let activeSatellites = 0;
    
    for (const tleItem of tleItems) {
      if (activeTLEIds.includes(tleItem.id)) {
        const satellite: SatelliteData = {
          name: tleItem.name,
          satrec: null, // Not needed with tle.js
          color: tleItem.color,
          position: { lat: 0, lng: 0, alt: 0 },
          velocity: { x: 0, y: 0, z: 0, magnitude: 0 },
          telemetry: this.telemetryGenerator.initializeSatelliteTelemetry(tleItem.name),
          orbitalParameters: this.getOrbitalParameters(tleItem.name) || undefined,
          active: true,
          visible: true
        };
        
        this.satellites.set(tleItem.name, satellite);
        this.orbitalPaths.set(tleItem.name, []);
        activeSatellites++;
      }
    }
    
    console.log(`Fleet initialized: ${activeSatellites} active satellites from ${tleItems.length} total satellites`);
  }

  /**
   * Fallback initialization if TLE database loading fails
   */
  private initializeFallbackFleet(): void {
    console.log('Initializing fallback satellite fleet...');
    // This would use hardcoded satellite data as a last resort
    // Implementation would be similar to the original simulator's fallback
  }

  /**
   * Start background TLE updates without blocking initialization
   */
  private startBackgroundTLEUpdates(): void {
    setTimeout(async () => {
      try {
        console.log('Starting background TLE updates...');
        const success = await this.tleUpdater.updateAllTLEs();
        if (success) {
          console.log('Background TLE updates completed successfully');
          this.initializeFleet(); // Reinitialize with updated TLEs
        } else {
          console.log('Some background TLE updates failed (this is normal)');
        }
      } catch (error) {
        console.log('Background TLE updates failed (this is normal):', error);
      }
    }, 5000); // Wait 5 seconds after initialization
  }

  /**
   * Main simulation update loop
   * This is called at the configured update rate
   */
  private updateSimulation(): void {
    if (!this.config.isRunning) return;

    const now = performance.now();
    const deltaTime = (now - this.lastFrameTime) * this.config.timeScale;
    this.simulationTime = new Date(this.simulationTime.getTime() + deltaTime);
    this.lastFrameTime = now;

    // Calculate sun position for this simulation time
    const sunPosition = calculateSunPosition(this.simulationTime);

    // Update all satellites
    for (const [name, satellite] of this.satellites) {
      this.updateSatellite(name, satellite, sunPosition);
    }

    // Emit telemetry update to clients
    this.emitTelemetryUpdate(sunPosition);
    
    // Emit frequency update
    this.emitFrequencyUpdate();
    
    // Update orbital paths periodically
    const pathUpdateInterval = Math.max(1000, 5000 / this.config.timeScale);
    if (now - this.lastPathUpdate >= pathUpdateInterval) {
      this.updateDynamicOrbitalPaths();
      this.lastPathUpdate = now;
    }
  }

  /**
   * Update a single satellite's position and telemetry
   */
  private updateSatellite(name: string, satellite: SatelliteData, sunPosition: any): void {
    // Get TLE data for this satellite
    const tleItem = this.tleManager.getTLEByName(name);
    if (!tleItem) {
      console.error(`No TLE data found for satellite: ${name}`);
      return;
    }

    // Update position using position calculator
    const positionResult = updateSatellitePosition(tleItem, this.simulationTime);
    if (positionResult) {
      satellite.position = positionResult.position;
      satellite.velocity = positionResult.velocity;
    }

    // Update telemetry using telemetry generator
    satellite.telemetry = this.telemetryGenerator.updateSatelliteTelemetry(
      name,
      satellite.position,
      sunPosition,
      this.simulationTime,
      this.failures
    );

    // Update orbital parameters
    satellite.orbitalParameters = this.getOrbitalParameters(name) || undefined;
  }

  /**
   * Update dynamic orbital paths for all satellites
   */
  private updateDynamicOrbitalPaths(): void {
    
    for (const [name, satellite] of this.satellites) {
      const tleItem = this.tleManager.getTLEByName(name);
      if (tleItem) {
        const dynamicPath = calculateDynamicOrbitalPath(
          name, 
          tleItem.tle, 
          this.simulationTime, 
          this.config
        );
        this.orbitalPaths.set(name, dynamicPath);
      }
    }
    
    // Emit updated orbital paths to clients
    this.emitOrbitalPaths();
  }

  /**
   * Emit telemetry updates to connected clients
   */
  private emitTelemetryUpdate(sunPosition: any): void {
    const satellites = Array.from(this.satellites.values()).map(sat => ({
      name: sat.name,
      position: sat.position,
      velocity: sat.velocity,
      telemetry: sat.telemetry,
      orbitalParameters: sat.orbitalParameters,
      active: sat.active,
      visible: sat.visible,
      color: sat.color
    }));

    const updateData: TelemetryUpdateData = {
      satellites,
      simulationTime: this.simulationTime,
      sunPosition
    };

    this.socketManager.emitTelemetryUpdate(updateData);
  }

  /**
   * Emit orbital paths to connected clients
   */
  private emitOrbitalPaths(): void {
    const orbitalPaths = Array.from(this.orbitalPaths.entries())
      .filter(([name, path]) => path.length > 1)
      .map(([name, path]) => ({
        name,
        coords: path,
        color: this.satellites.get(name)!.color
      }));

    const pathsData: OrbitalPathsUpdateData = {
      orbitalPaths
    };

    this.socketManager.emitOrbitalPathsUpdate(pathsData);
  }

  /**
   * Emit frequency updates to connected clients
   */
  private emitFrequencyUpdate(): void {
    const dataPoints = this.socketManager.getTelemetryCounter() * this.satellites.size;
    const simTime = this.simulationTime.toISOString().substr(11, 8);
    
    this.socketManager.emitFrequencyUpdate(dataPoints, simTime);
  }

  /**
   * Broadcast configuration changes to clients
   */
  private broadcastConfig(): void {
    const stateData: SimulationStateData = {
      config: this.config,
      failures: Array.from(this.failures)
    };

    this.socketManager.broadcastSimulationState(stateData);
  }

  /**
   * Restart the update loop with current configuration
   */
  private restartUpdateLoop(): void {
    if (this.updateLoop) {
      clearInterval(this.updateLoop);
    }
    this.updateLoop = setInterval(() => this.updateSimulation(), 1000 / this.config.updateRate);
  }

  // Public API methods for controlling the simulation

  /**
   * Start the simulation
   */
  public start(): void {
    this.config.isRunning = true;
    this.restartUpdateLoop();
    
    // Calculate initial orbital paths
    this.updateDynamicOrbitalPaths();
    
    // Start automatic TLE updates
    this.tleUpdater.startAutoUpdates();
    this.tleUpdater.checkTLEAges();
    
    this.broadcastConfig();
    console.log('🚀 Satellite simulator started');
  }

  /**
   * Stop the simulation
   */
  public stop(): void {
    if (this.updateLoop) {
      clearInterval(this.updateLoop);
      this.updateLoop = null;
    }
    this.config.isRunning = false;
    this.tleUpdater.stopAutoUpdates();
    this.broadcastConfig();
    console.log('⏹️ Satellite simulator stopped');
  }

  /**
   * Check if simulation is running
   */
  public isRunning(): boolean {
    return this.config.isRunning;
  }

  /**
   * Get current simulation state
   */
  public getState(): SimulationState {
    return {
      simulationTime: this.simulationTime,
      config: this.config,
      satellites: this.satellites,
      orbitalPaths: this.orbitalPaths,
      failures: this.failures,
      telemetryCounter: this.socketManager.getTelemetryCounter()
    };
  }

  /**
   * Configuration methods
   */
  public setTimeScale(scale: number): void {
    if (typeof scale !== 'number' || !isFinite(scale) || scale <= 0) {
      console.warn(`Invalid time scale value: ${scale}`);
      return;
    }
    this.config.timeScale = scale;
    this.broadcastConfig();
  }

  public setUpdateRate(rate: number): void {
    if (typeof rate !== 'number' || !isFinite(rate) || rate <= 0) {
      console.warn(`Invalid update rate value: ${rate}`);
      return;
    }
    this.config.updateRate = rate;
    this.restartUpdateLoop();
    this.broadcastConfig();
  }

  public toggleSimulation(): void {
    if (this.config.isRunning) {
      this.stop();
    } else {
      this.start();
    }
  }

  public resetSimulation(): void {
    this.simulationTime = new Date();
    this.socketManager.resetTelemetryCounter();
    this.config.selectedSatellite = null;
    this.orbitalPaths.forEach(path => path.length = 0);
    this.failures.clear();
    
    // Reset all telemetry
    this.telemetryGenerator.clearAllTelemetry();
    for (const [name] of this.satellites) {
      this.telemetryGenerator.initializeSatelliteTelemetry(name);
    }
    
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
    this.emitOrbitalPaths();
    this.broadcastConfig();
  }

  public setOrbitalPathOrbits(orbits: number): void {
    this.config.orbitalPathOrbits = Math.max(1, Math.min(3, orbits));
    this.updateDynamicOrbitalPaths();
    this.broadcastConfig();
  }

  public setOrbitalPathResolution(resolution: number): void {
    this.config.orbitalPathResolution = Math.max(0.5, Math.min(10, resolution));
    this.updateDynamicOrbitalPaths();
    this.broadcastConfig();
  }

  /**
   * Failure simulation methods
   */
  public injectFailure(type: string): void {
    this.failures.add(type);
    this.broadcastConfig();
  }

  public removeFailure(type: string): void {
    this.failures.delete(type);
    this.broadcastConfig();
  }

  /**
   * Satellite management methods
   */
  public setSatelliteVisibility(name: string, visible: boolean): void {
    const satellite = this.satellites.get(name);
    if (satellite) {
      satellite.visible = visible;
      console.log(`🔘 Satellite ${name} visibility set to: ${visible}`);
      this.emitTelemetryUpdate(calculateSunPosition(this.simulationTime));
    }
  }

  /**
   * TLE management methods
   */
  public getTLEAge(satelliteName: string): number | null {
    return this.tleUpdater.getTLEAge(satelliteName);
  }

  public async updateTLEs(): Promise<boolean> {
    console.log('🔄 Manual TLE update requested');
    const success = await this.tleUpdater.updateAllTLEs();
    if (success) {
      this.initializeFleet();
      console.log('✅ TLE update completed, fleet reinitialized');
    }
    return success;
  }

  public checkTLEAges(): void {
    this.tleUpdater.checkTLEAges();
  }

  /**
   * TLE CRUD operations - delegate to TLEManager
   */
  public createTLE(data: any): { success: boolean; errors?: string[] } {
    const result = this.tleManager.createTLE(data);
    if (result.success) {
      this.socketManager.emitTLEUpdate('created', data);
    }
    return result;
  }

  public updateTLE(data: any): { success: boolean; errors?: string[] } {
    const result = this.tleManager.updateTLE(data);
    if (result.success) {
      this.socketManager.emitTLEUpdate('updated', data);
    }
    return result;
  }

  public deleteTLE(id: string): void {
    this.tleManager.deleteTLE(id);
    this.socketManager.emitTLEUpdate('deleted', { id });
  }

  public toggleTLEActive(id: string, isActive: boolean): void {
    this.tleManager.toggleTLEActive(id, isActive);
    this.syncSatellitesWithTLEItems();
    this.socketManager.emitTLEUpdate('activated', { id, isActive });
  }

  public validateTLE(tle: string): any {
    return this.tleManager.validateTLE(tle);
  }

  public getTLEItems(): any[] {
    return this.tleManager.getTLEItems();
  }

  public getActiveTLEItems(): string[] {
    return this.tleManager.getActiveTLEItems();
  }

  public syncActiveTLEs(activeItems: string[]): void {
    this.tleManager.syncActiveTLEs(activeItems);
    this.syncSatellitesWithTLEItems();
    this.socketManager.emitTLEUpdate('synced', { activeItems });
  }

  public getCelestrakCategories(): any[] {
    return this.tleManager.getCelestrakCategories();
  }

  /**
   * Synchronize satellites with active TLE items
   */
  private syncSatellitesWithTLEItems(): void {
    this.satellites.clear();
    this.orbitalPaths.clear();
    
    const tleItems = this.tleManager.getTLEItems();
    const activeTLEIds = this.tleManager.getActiveTLEItems();
    
    for (const tleItem of tleItems) {
      if (activeTLEIds.includes(tleItem.id)) {
        const satellite: SatelliteData = {
          name: tleItem.name,
          satrec: null,
          color: tleItem.color,
          position: { lat: 0, lng: 0, alt: 0 },
          velocity: { x: 0, y: 0, z: 0, magnitude: 0 },
          telemetry: this.telemetryGenerator.initializeSatelliteTelemetry(tleItem.name),
          orbitalParameters: this.getOrbitalParameters(tleItem.name) || undefined,
          active: true,
          visible: true
        };
        
        this.satellites.set(tleItem.name, satellite);
        this.orbitalPaths.set(tleItem.name, []);
      }
    }
    
    console.log(`🔄 Satellites synchronized: ${this.satellites.size} active satellites`);
  }

  /**
   * Get orbital parameters for a satellite
   */
  public getOrbitalParameters(satelliteName: string, currentTime?: Date): OrbitalParameters | null {
    const tleItem = this.tleManager.getTLEByName(satelliteName);
    if (!tleItem) return null;
    
    return getOrbitalParameters(
      satelliteName, 
      tleItem.tle, 
      currentTime || this.simulationTime
    );
  }

  /**
   * Getter methods
   */
  public getConfig(): SimulationConfig {
    return this.config;
  }

  public getSatellites(): Map<string, SatelliteData> {
    return this.satellites;
  }

  public getFailures(): Set<string> {
    return this.failures;
  }

  /**
   * Send initial data to a newly connected client
   */
  public sendInitialDataToClient(socket: any): void {
    console.log(`📡 Sending initial data to client ${socket.id}`);
    
    // Prepare telemetry data
    const satellites = Array.from(this.satellites.values()).map(sat => ({
      name: sat.name,
      position: sat.position,
      velocity: sat.velocity,
      telemetry: sat.telemetry,
      orbitalParameters: sat.orbitalParameters,
      active: sat.active,
      visible: sat.visible,
      color: sat.color
    }));

    const sunPosition = calculateSunPosition(this.simulationTime);
    
    const telemetryData: TelemetryUpdateData = {
      satellites,
      simulationTime: this.simulationTime,
      sunPosition
    };

    // Prepare orbital paths data
    const orbitalPaths = Array.from(this.orbitalPaths.entries())
      .filter(([name, path]) => path.length > 1)
      .map(([name, path]) => ({
        name,
        coords: path,
        color: this.satellites.get(name)!.color
      }));

    const pathsData: OrbitalPathsUpdateData = {
      orbitalPaths
    };

    // Prepare simulation state data
    const stateData: SimulationStateData = {
      config: this.config,
      failures: Array.from(this.failures)
    };

    // Send all initial data
    this.socketManager.sendInitialDataToClient(socket, telemetryData, pathsData, stateData);
  }
} 