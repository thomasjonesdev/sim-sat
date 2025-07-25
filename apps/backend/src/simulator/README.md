# Satellite Simulator Architecture Documentation

## Overview

The Satellite Simulator is a real-time orbital mechanics simulation system that tracks satellites, generates realistic telemetry data, and provides live updates to connected clients via WebSocket. The system has been refactored into modular components for better maintainability and understanding.

## Architecture Diagram

```
                    ┌─────────────────────────────────────────┐
                    │          SatelliteSimulator             │
                    │         (Main Coordinator)              │
                    └─────────────────────────────────────────┘
                                       │
           ┌───────────────────────────┼───────────────────────────┐
           │                           │                           │
           ▼                           ▼                           ▼
    ┌─────────────┐            ┌─────────────┐            ┌─────────────┐
    │ TLEManager  │            │PositionCalc │            │TelemetryGen │
    │             │            │             │            │             │
    │ • TLE Data  │            │ • Orbital   │            │ • Power     │
    │ • Validation│            │   Mechanics │            │ • Thermal   │
    │ • CRUD Ops  │            │ • SGP4      │            │ • Attitude  │
    │ • Sync      │            │ • Paths     │            │ • Comms     │
    └─────────────┘            └─────────────┘            └─────────────┘
           │                           │                           │
           └───────────────────────────┼───────────────────────────┘
                                       ▼
                              ┌─────────────┐
                              │SocketManager│
                              │             │
                              │ • WebSocket │
                              │ • Broadcast │
                              │ • Events    │
                              │ • Clients   │
                              └─────────────┘
                                       │
                                       ▼
                              ┌─────────────┐
                              │  Frontend   │
                              │   Clients   │
                              └─────────────┘
```

## Core Components

### 1. SatelliteSimulator (Main Coordinator)

**File**: `SatelliteSimulator.ts`

The main orchestrator that coordinates all components and manages the simulation lifecycle.

#### Responsibilities:
- Initialize and coordinate all subsystems
- Run the main simulation update loop
- Manage simulation state and configuration
- Handle public API for external control
- Coordinate data flow between components

#### Key Methods:
- `start()` / `stop()` - Control simulation execution
- `updateSimulation()` - Main update loop
- `updateSatellite()` - Update individual satellite
- Configuration methods (`setTimeScale`, `setUpdateRate`, etc.)

#### Update Loop Flow:
```
1. Calculate elapsed time with time scale
2. Update simulation time
3. Calculate sun position
4. For each satellite:
   a. Get TLE data from TLEManager
   b. Calculate position via PositionCalculator
   c. Generate telemetry via TelemetryGenerator
   d. Update orbital parameters
5. Emit updates via SocketManager
6. Update orbital paths periodically
```

### 2. TLEManager

**File**: `TLEManager.ts`

Manages Two-Line Element (TLE) data for satellites, including loading, validation, and CRUD operations.

#### What are TLEs?
Two-Line Element sets are standardized data formats that describe satellite orbits. They contain:
- **Line 0**: Satellite name (optional)
- **Line 1**: Catalog number, epoch, orbital decay, etc.
- **Line 2**: Inclination, right ascension, eccentricity, etc.

#### Responsibilities:
- Load satellite database from external sources
- Validate TLE format and data integrity
- Manage active/inactive satellite states
- Provide CRUD operations for TLE data
- Synchronize TLE data between frontend/backend

#### Key Methods:
- `initialize()` - Load satellite database
- `createTLE()` / `updateTLE()` / `deleteTLE()` - CRUD operations
- `validateTLE()` - Comprehensive TLE validation
- `toggleTLEActive()` - Manage active satellites
- `syncActiveTLEs()` - Synchronize with frontend

#### TLE Validation Process:
```
1. Check line count (minimum 2 lines)
2. Validate line format (must start with "1 " and "2 ")
3. Check line length (exactly 69 characters)
4. Extract and validate orbital elements:
   - NORAD ID
   - Epoch (time reference)
   - Inclination
   - Eccentricity
   - Mean motion
5. Calculate derived parameters
```

### 3. PositionCalculator

**File**: `PositionCalculator.ts`

Handles all orbital mechanics calculations, position propagation, and orbital path generation.

#### Responsibilities:
- Calculate satellite positions using SGP4 propagation
- Generate dynamic orbital paths
- Compute orbital parameters and Keplerian elements
- Calculate sun position for lighting simulation
- Provide orbital mechanics utilities

#### Key Concepts:

##### SGP4 Propagation
SGP4 (Simplified General Perturbations) is the standard algorithm for propagating satellite orbits from TLE data. It accounts for:
- Earth's gravitational field
- Atmospheric drag
- Solar radiation pressure
- Lunar/solar gravitational effects

##### Keplerian Elements
Classical orbital elements that describe an orbit:
- **Inclination**: Angle between orbital plane and equator
- **Right Ascension**: Longitude of ascending node
- **Eccentricity**: Shape of orbit (0 = circular, 1 = parabolic)
- **Argument of Perigee**: Orientation of ellipse in orbital plane
- **Mean Anomaly**: Position of satellite in orbit
- **Mean Motion**: Average angular velocity

##### Dynamic Orbital Paths
Instead of static pre-calculated paths, the system generates orbital paths dynamically:
```
1. Calculate orbital period from TLE data
2. Determine time coverage (period × number of orbits)
3. Calculate time step based on resolution setting
4. Generate points centered around current time:
   - Points behind current position (past)
   - Current position
   - Points ahead of current position (future)
```

#### Key Methods:
- `calculatePositionAtTime()` - Position at specific timestamp
- `updateSatellitePosition()` - Current position and velocity
- `calculateDynamicOrbitalPath()` - Generate orbital trajectory
- `calculateSunPosition()` - Solar position for lighting
- `getOrbitalParameters()` - Complete orbital analysis

### 4. TelemetryGenerator

**File**: `TelemetryGenerator.ts`

Simulates realistic satellite telemetry data for various onboard systems.

#### Systems Simulated:

##### Power System
Simulates satellite power generation and consumption:
- **Solar Panels**: Power generation based on sunlight exposure
- **Battery**: Charging/discharging cycles with efficiency curves
- **Power Draw**: Variable consumption for different operations
- **Voltage**: Realistic voltage variations under load

```typescript
// Power generation algorithm
if (inSunlight) {
  solar = (150-250W) * solarEfficiency * sunAngle
} else {
  solar = 0
}

batteryChange = (solarPower - powerDraw) / batteryCapacity * deltaTime
```

##### Thermal System
Models satellite temperature regulation:
- **Core Temperature**: Internal spacecraft temperature
- **Solar Panel Temperature**: Based on solar exposure
- **Battery Temperature**: Affected by charge/discharge activity
- **Thermal Control**: Active temperature regulation

```typescript
// Thermal modeling
if (inSunlight) {
  thermalInput = solarHeating + internalHeatGeneration
} else {
  radiativeCooling = (coreTemp - spaceTemp) * coolingRate
}
```

##### Attitude Control
Simulates spacecraft orientation and stabilization:
- **Roll/Pitch/Yaw**: 3-axis orientation angles
- **Angular Rates**: Rotation velocities
- **Disturbances**: Atmospheric drag, solar pressure, magnetic field
- **Control System**: Active stabilization

##### Communications
Models signal quality and data transmission:
- **Signal Strength**: Based on altitude and atmospheric conditions
- **Data Rate**: Dependent on signal quality
- **Packet Loss**: Inversely related to signal strength
- **Interference**: Random atmospheric and electronic noise

#### Key Methods:
- `initializeSatelliteTelemetry()` - Initialize telemetry state
- `updateSatelliteTelemetry()` - Update all subsystems
- `updatePowerSystem()` - Power simulation
- `updateThermalSystem()` - Thermal simulation
- `updateAttitudeSystem()` - Attitude simulation
- `updateCommunicationsSystem()` - Communications simulation
- `applyFailures()` - Simulate system failures

### 5. SocketManager

**File**: `SocketManager.ts`

Manages all WebSocket communication with connected clients.

#### Responsibilities:
- Handle client connections and disconnections
- Broadcast real-time updates to all clients
- Manage different types of socket events
- Track connection statistics
- Provide client-specific communication

#### Socket Events:

##### Telemetry Updates (`TELEMETRY_UPDATE`)
Real-time satellite position and telemetry data:
```typescript
interface TelemetryUpdateData {
  satellites: Array<{
    name: string;
    position: {lat, lng, alt};
    velocity: {x, y, z, magnitude};
    telemetry: SatelliteTelemetry;
    orbitalParameters: OrbitalParameters;
    active: boolean;
    visible: boolean;
    color: string;
  }>;
  simulationTime: Date;
  sunPosition: SunPosition;
}
```

##### Orbital Path Updates (`ORBITAL_PATHS_UPDATE`)
Dynamic orbital trajectory data:
```typescript
interface OrbitalPathsUpdateData {
  orbitalPaths: Array<{
    name: string;
    coords: [lat, lng, alt][];
    color: string;
  }>;
}
```

##### Simulation State (`SIMULATION_STATE`)
Configuration and control state:
```typescript
interface SimulationStateData {
  config: SimulationConfig;
  failures: string[];
}
```

##### Frequency Updates (`FREQUENCY_UPDATE`)
Performance and metrics data:
```typescript
interface FrequencyUpdateData {
  actualFreq: number;
  dataPoints: number;
  simTime: string;
}
```

#### Key Methods:
- `emitTelemetryUpdate()` - Broadcast satellite data
- `emitOrbitalPathsUpdate()` - Broadcast orbital paths
- `broadcastSimulationState()` - Broadcast configuration
- `sendInitialDataToClient()` - Initialize new clients
- `getConnectionStats()` - Monitor performance

## Data Flow

### Initialization Flow
```
1. SatelliteSimulator constructor
2. TLEManager.initialize() - Load satellite database
3. initializeFleet() - Create satellite objects
4. startBackgroundTLEUpdates() - Begin TLE updates
5. SocketManager setup - Prepare WebSocket handling
```

### Update Loop Flow
```
1. Check if simulation is running
2. Calculate time delta with time scale
3. Update simulation time
4. Calculate sun position
5. For each satellite:
   a. Get TLE from TLEManager
   b. Calculate position via PositionCalculator
   c. Generate telemetry via TelemetryGenerator
   d. Update orbital parameters
6. Emit telemetry via SocketManager
7. Update orbital paths (periodically)
8. Emit frequency metrics
```

### Client Connection Flow
```
1. Client connects to WebSocket
2. SocketManager handles connection
3. SatelliteSimulator.sendInitialDataToClient()
4. Send current telemetry data
5. Send current orbital paths
6. Send current simulation state
7. Client receives real-time updates
```

## Configuration Options

### Simulation Config
- `isRunning`: Whether simulation is active
- `timeScale`: Time acceleration factor (1x = real-time)
- `updateRate`: Updates per second (Hz)
- `selectedSatellite`: Currently selected satellite
- `isFollowing`: Camera follow mode
- `showPaths`: Display orbital paths
- `orbitalPathOrbits`: Number of orbits to show (1-3)
- `orbitalPathResolution`: Path point spacing (minutes)

### TLE Config
- Active satellite selection
- TLE update intervals
- Validation settings
- Data source configuration

### Telemetry Config
- Failure simulation settings
- System parameter ranges
- Update frequencies
- Noise characteristics

## Performance Considerations

### Update Rate Optimization
The system uses adaptive update intervals:
- Telemetry updates: Configurable rate (default: 10 Hz)
- Orbital path updates: Scaled with time scale
- Socket broadcasts: Only when clients connected
- TLE updates: Background, non-blocking

### Memory Management
- Dynamic orbital paths prevent memory bloat
- Telemetry state management per satellite
- Client connection tracking
- Automatic cleanup on disconnect

### Scalability Features
- Component-based architecture
- Modular telemetry systems
- Efficient socket broadcasting
- Background TLE updates

## Error Handling

### TLE Validation Errors
- Malformed TLE data
- Invalid orbital elements
- Epoch age warnings
- Checksum validation

### Position Calculation Errors
- SGP4 propagation failures
- Invalid time ranges
- Coordinate conversion issues
- Numerical precision limits

### Telemetry Simulation Errors
- Parameter out of range
- System failure states
- Temperature excursions
- Power system faults

### Socket Communication Errors
- Client disconnections
- Message delivery failures
- Protocol version mismatches
- Rate limiting

## Testing Strategy

### Unit Tests
- Individual component testing
- TLE validation algorithms
- Orbital mechanics calculations
- Telemetry generation logic

### Integration Tests
- Component interaction testing
- Data flow validation
- Socket communication testing
- Configuration synchronization

### Performance Tests
- Update rate stability
- Memory usage profiling
- Client connection scaling
- Long-running simulation tests

## Future Enhancements

### Planned Features
- Ground station pass predictions
- Collision detection and avoidance
- More detailed atmospheric models
- Advanced failure scenarios
- Historical data playback
- Custom satellite creation tools

### Scalability Improvements
- Distributed simulation support
- Database persistence
- Caching strategies
- Load balancing
- Real-time TLE feeds

## Troubleshooting

### Common Issues
1. **TLE Loading Failures**: Check network connectivity and TLE source availability
2. **Position Calculation Errors**: Verify TLE data quality and epoch age
3. **Socket Connection Issues**: Check firewall settings and WebSocket support
4. **Performance Problems**: Monitor update rates and client connection counts

### Debug Tools
- Console logging with component prefixes
- Performance metrics collection
- Socket connection monitoring
- TLE validation reporting

### Monitoring
- Connection statistics
- Update frequency tracking
- Error rate monitoring
- Memory usage alerts

This architecture provides a solid foundation for real-time satellite simulation with clear separation of concerns, extensive documentation, and robust error handling. 