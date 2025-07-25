import { Server, Socket } from 'socket.io';
import { 
  ServerToClientEvents,
  ClientToServerEvents,
  SimulationConfig,
  SatelliteData,
  OrbitalPath,
  SOCKET_EVENTS
} from '@sim-sat/shared';
import { SunPosition } from './PositionCalculator.js';

/**
 * SocketManager - Handles all WebSocket communication with clients
 * 
 * This class is responsible for:
 * - Managing WebSocket connections
 * - Handling client commands and configuration changes
 * - Sending real-time telemetry data
 * - Broadcasting orbital path updates
 * - Managing simulation state synchronization
 * 
 * Socket Events Handled:
 * - Telemetry updates (satellite positions, telemetry data)
 * - Orbital path updates (dynamic path calculations)
 * - Simulation state changes (start/stop, configuration)
 * - Frequency updates (performance metrics)
 * - Client connection management
 */

export interface TelemetryUpdateData {
  satellites: Array<{
    name: string;
    position: { lat: number; lng: number; alt: number };
    velocity: { x: number; y: number; z: number; magnitude: number };
    telemetry: any;
    orbitalParameters: any;
    active: boolean;
    visible: boolean;
    color: string;
  }>;
  simulationTime: Date;
  sunPosition: SunPosition;
}

export interface OrbitalPathsUpdateData {
  orbitalPaths: OrbitalPath[];
}

export interface FrequencyUpdateData {
  actualFreq: number;
  dataPoints: number;
  simTime: string;
}

export interface SimulationStateData {
  config: SimulationConfig;
  failures: string[];
}

export class SocketManager {
  private io: Server<ClientToServerEvents, ServerToClientEvents>;
  private telemetryCounter = 0;
  private lastFreqUpdate = performance.now();
  private connectedClients = new Set<string>();

  constructor(io: Server<ClientToServerEvents, ServerToClientEvents>) {
    this.io = io;
    this.setupEventHandlers();
  }

  /**
   * Set up WebSocket event handlers
   */
  private setupEventHandlers(): void {
    this.io.on('connection', (socket) => {
      this.handleClientConnection(socket);
    });
  }

  /**
   * Handle new client connections
   */
  private handleClientConnection(socket: Socket): void {
    const clientId = socket.id;
    this.connectedClients.add(clientId);
    
    console.log(`Client connected: ${clientId} (${this.connectedClients.size} total clients)`);

    // Set up client-specific event handlers
    socket.on('disconnect', () => {
      this.handleClientDisconnection(clientId);
    });

    socket.on('error', (error) => {
      console.error(`Socket error for client ${clientId}:`, error);
    });

    // Example: Handle client commands (you can add more as needed)
    socket.on('requestInitialData', () => {
      console.log(`Client ${clientId} requested initial data`);
      // The simulator should call sendInitialDataToClient when this event is received
    });
  }

  /**
   * Handle client disconnections
   */
  private handleClientDisconnection(clientId: string): void {
    this.connectedClients.delete(clientId);
    console.log(`Client disconnected: ${clientId} (${this.connectedClients.size} total clients)`);
  }

  /**
   * Broadcast telemetry updates to all connected clients
   * This is the main real-time data stream containing satellite positions and telemetry
   */
  emitTelemetryUpdate(data: TelemetryUpdateData): void {
    if (this.connectedClients.size === 0) return;
    
    this.telemetryCounter++;
    
    // Broadcast to all connected clients
    // it's in all caps because it's a constant
    this.io.emit(SOCKET_EVENTS.TELEMETRY_UPDATE, data);

    // Log occasionally for debugging
    // if (this.telemetryCounter % 100 === 0) {
    //   console.log(`Telemetry update #${this.telemetryCounter} sent to ${this.connectedClients.size} clients`);
    // }
  }

  /**
   * Broadcast orbital path updates to all connected clients
   * These contain the calculated orbital trajectories for visualization
   */
  emitOrbitalPathsUpdate(data: OrbitalPathsUpdateData): void {
    if (this.connectedClients.size === 0) return;
    
    // console.log(`Emitting orbital paths: ${data.orbitalPaths.length} satellites to ${this.connectedClients.size} clients`);
    
    // Log path details for debugging
    data.orbitalPaths.forEach(path => {
      console.log(`  - ${path.name}: ${path.coords.length} points`);
    });

    this.io.emit(SOCKET_EVENTS.ORBITAL_PATHS_UPDATE, data);
  }

  /**
   * Broadcast frequency/performance updates to all connected clients
   * Contains metrics about simulation performance and update rates
   */
  emitFrequencyUpdate(dataPoints: number, simTime: string): void {
    if (this.connectedClients.size === 0) return;
    
    const now = performance.now();
    
    // Send frequency updates every second
    if (now - this.lastFreqUpdate >= 1000) {
      const actualFreq = this.telemetryCounter;
      
      const data: FrequencyUpdateData = {
        actualFreq,
        dataPoints,
        simTime
      };
      
      this.io.emit(SOCKET_EVENTS.FREQUENCY_UPDATE, data);
      
      // Reset counter and update timestamp
      this.telemetryCounter = 0;
      this.lastFreqUpdate = now;
    }
  }

  /**
   * Broadcast simulation state changes to all connected clients
   * Used for configuration updates, start/stop events, failures, etc.
   */
  broadcastSimulationState(data: SimulationStateData): void {
    if (this.connectedClients.size === 0) return;
    
    console.log(`Broadcasting simulation state to ${this.connectedClients.size} clients:`, {
      isRunning: data.config.isRunning,
      timeScale: data.config.timeScale,
      updateRate: data.config.updateRate,
      failures: data.failures
    });

    this.io.emit(SOCKET_EVENTS.SIMULATION_STATE, data);
  }

  /**
   * Send initial data to a specific client
   * Called when a client first connects or requests initial data
   */
  sendInitialDataToClient(
    socket: Socket, 
    telemetryData: TelemetryUpdateData,
    orbitalPathsData: OrbitalPathsUpdateData,
    simulationState: SimulationStateData
  ): void {
    console.log(`Sending initial data to client ${socket.id}`);
    
    // Send current telemetry data
    socket.emit(SOCKET_EVENTS.TELEMETRY_UPDATE, telemetryData);
    
    // Send current orbital paths
    socket.emit(SOCKET_EVENTS.ORBITAL_PATHS_UPDATE, orbitalPathsData);
    
    // Send current simulation state
    socket.emit(SOCKET_EVENTS.SIMULATION_STATE, simulationState);

    console.log(`Initial data sent to client: ${telemetryData.satellites.length} satellites, ${orbitalPathsData.orbitalPaths.length} orbital paths`);
  }

  /**
   * Send a custom event to all clients
   */
  broadcast(event: string, data: any): void {
    if (this.connectedClients.size === 0) return;
    
    console.log(`Broadcasting custom event '${event}' to ${this.connectedClients.size} clients`);
    this.io.emit(event as any, data);
  }

  /**
   * Send a custom event to a specific client
   */
  sendToClient(clientId: string, event: string, data: any): void {
    const socket = this.io.sockets.sockets.get(clientId);
    if (socket) {
      console.log(`Sending custom event '${event}' to client ${clientId}`);
      socket.emit(event as any, data);
    } else {
      console.warn(`Client ${clientId} not found`);
    }
  }

  /**
   * Get the number of connected clients
   */
  getConnectedClientsCount(): number {
    return this.connectedClients.size;
  }

  /**
   * Get list of connected client IDs
   */
  getConnectedClientIds(): string[] {
    return Array.from(this.connectedClients);
  }

  /**
   * Check if any clients are connected
   */
  hasConnectedClients(): boolean {
    return this.connectedClients.size > 0;
  }

  /**
   * Get telemetry counter (for frequency calculations)
   */
  getTelemetryCounter(): number {
    return this.telemetryCounter;
  }

  /**
   * Reset telemetry counter
   */
  resetTelemetryCounter(): void {
    this.telemetryCounter = 0;
  }

  /**
   * Disconnect all clients (useful for shutdown)
   */
  disconnectAllClients(): void {
    console.log(`Disconnecting all ${this.connectedClients.size} clients`);
    this.io.disconnectSockets();
    this.connectedClients.clear();
  }

  /**
   * Send error message to all clients
   */
  broadcastError(error: string, details?: any): void {
    console.error(`Broadcasting error to ${this.connectedClients.size} clients:`, error, details);
    this.broadcast('error', { message: error, details });
  }

  /**
   * Send success message to all clients
   */
  broadcastSuccess(message: string, details?: any): void {
    console.log(`Broadcasting success to ${this.connectedClients.size} clients:`, message);
    this.broadcast('success', { message, details });
  }

  /**
   * Get connection statistics
   */
  getConnectionStats(): {
    connectedClients: number;
    telemetryUpdates: number;
    averageUpdatesPerSecond: number;
  } {
    const uptimeSeconds = (performance.now() - this.lastFreqUpdate) / 1000;
    const averageUpdatesPerSecond = uptimeSeconds > 0 ? this.telemetryCounter / uptimeSeconds : 0;

    return {
      connectedClients: this.connectedClients.size,
      telemetryUpdates: this.telemetryCounter,
      averageUpdatesPerSecond: Math.round(averageUpdatesPerSecond * 100) / 100
    };
  }

  /**
   * Emit TLE-related events to clients
   */
  emitTLEUpdate(eventType: 'created' | 'updated' | 'deleted' | 'activated' | 'synced', data: any): void {
    if (this.connectedClients.size === 0) return;
    
    console.log(`Emitting TLE ${eventType} event to ${this.connectedClients.size} clients`);
    this.broadcast(`tle_${eventType}`, data);
  }

  /**
   * Emit system health information
   */
  emitSystemHealth(health: {
    memoryUsage: number;
    cpuUsage: number;
    updateRate: number;
    errors: string[];
  }): void {
    if (this.connectedClients.size === 0) return;
    
    this.broadcast('system_health', health);
  }
} 