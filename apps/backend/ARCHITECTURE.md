# Backend Architecture Documentation

## Overview

The satellite simulation backend is a real-time orbital mechanics simulation system built with Node.js, Express, and Socket.IO. It provides a WebSocket API for real-time satellite tracking, telemetry generation, and orbital visualization.

## System Architecture

### High-Level Architecture

```mermaid
graph TB
    subgraph "Entry Point"
        A["index.ts<br/>Express + Socket.IO Server"]
    end
    
    subgraph "Core Simulation"
        B["SatelliteSimulator<br/>Main Coordinator"]
        C["TLEManager<br/>Satellite Catalog Management"]
        D["PositionCalculator<br/>Orbital Mechanics"]
        E["TelemetryGenerator<br/>Semi Realistic Telemetry Simulation"]
        F["SocketManager<br/>WebSocket Communication"]
        G["TLEUpdater<br/>External TLE Updates"]
    end
    
    subgraph "External Systems"
        H["Celestrak API<br/>TLE Data Source"]
        I["Frontend Clients<br/>React Application"]
    end
    
    subgraph "Data"
        J["TLE Database<br/>satellite-database.json"]
        K["Shared Types<br/>@sim-sat/shared"]
    end
    
    A --> B
    B --> C
    B --> D
    B --> E
    B --> F
    B --> G
    
    C --> J
    G --> H
    F --> I
    
    C -.-> K
    D -.-> K
    E -.-> K
    F -.-> K
    
    F --> |"Real-time Updates"| I
    I --> |"Commands & Config"| F
    G --> |"Fetch Updated TLEs"| H
    C --> |"Load Satellites"| J
```

### Component Details

- **index.ts**: Express server with Socket.IO integration, handles HTTP endpoints and WebSocket connections
- **SatelliteSimulator**: Main orchestrator coordinating all simulation components
- **TLEManager**: Manages Two-Line Element data for satellite catalog operations
- **PositionCalculator**: Pure functions for orbital mechanics using SGP4 propagation
- **TelemetryGenerator**: Simulates realistic satellite telemetry data
- **SocketManager**: Handles WebSocket communication and real-time data broadcasting
- **TLEUpdater**: Manages automatic updates from Celestrak API

## Class Structure

```mermaid
classDiagram
    class SatelliteSimulator {
        -satellites: Map~string, SatelliteData~
        -orbitalPaths: Map~string, Array~
        -failures: Set~string~
        -simulationTime: Date
        -config: SimulationConfig
        -updateLoop: NodeJS.Timeout
        -tleManager: TLEManager
        -telemetryGenerator: TelemetryGenerator
        -socketManager: SocketManager
        -tleUpdater: TLEUpdater
        +start() void
        +stop() void
        +updateSimulation() void
        +setTimeScale(scale: number) void
        +toggleSimulation() void
        +selectSatellite(name: string) void
        +injectFailure(type: string) void
        +removeFailure(type: string) void
    }
    
    class TLEManager {
        -tleItems: Map~string, TLEItem~
        -activeTLEItems: Set~string~
        +initialize() Promise~void~
        +createTLE(data: any) ValidationResult
        +updateTLE(data: any) ValidationResult
        +deleteTLE(id: string) void
        +validateTLE(tle: string) TLEValidationResult
        +toggleTLEActive(id: string, active: boolean) void
        +syncActiveTLEs(items: string[]) void
        +getTLEItems() TLEItem[]
        +getActiveTLEItems() TLEItem[]
    }
    
    class SocketManager {
        -io: Server
        -telemetryCounter: number
        -connectedClients: Set~string~
        +emitTelemetryUpdate(data: TelemetryUpdateData) void
        +emitOrbitalPathsUpdate(data: OrbitalPathsUpdateData) void
        +emitFrequencyUpdate(data: FrequencyUpdateData) void
        +emitSimulationState(data: SimulationStateData) void
        +sendInitialDataToClient(socket: Socket) void
    }
    
    class TelemetryGenerator {
        -satelliteTelemetryStates: Map~string, TelemetryState~
        +initializeSatelliteTelemetry(name: string) SatelliteTelemetry
        +updateSatelliteTelemetry() SatelliteTelemetry
        +applyFailures(telemetry: SatelliteTelemetry, failures: Set~string~) void
        +calculatePowerSystems() void
        +calculateThermalSystems() void
        +calculateAttitudeControl() void
        +calculateCommunications() void
    }
    
    class TLEUpdater {
        -updateTimer: NodeJS.Timeout
        +startPeriodicUpdates() void
        +stopPeriodicUpdates() void
        +updateFromCelestrak() Promise~boolean~
        +fetchCelestrakData(group: string) Promise~CelestrakTLE[]~
        +parseAndUpdateTLEs(data: CelestrakTLE[]) boolean
        +getCelestrakCategories() string[]
    }
    
    class PositionCalculator {
        <<module>>
        +updateSatellitePosition()
        +calculateDynamicOrbitalPath()
        +calculateSunPosition()
        +getOrbitalParameters()
        +convertToCartesian()
        +calculateEclipse()
    }
    
    SatelliteSimulator --> TLEManager
    SatelliteSimulator --> TelemetryGenerator
    SatelliteSimulator --> SocketManager
    SatelliteSimulator --> TLEUpdater
    SatelliteSimulator ..> PositionCalculator : uses
    TLEManager ..> PositionCalculator : uses
    TelemetryGenerator ..> PositionCalculator : uses
```

## Data Flow

### Main Simulation Loop

```mermaid
flowchart TD
    A["🚀 Simulation Update Loop<br/>Every ~16ms (60 FPS)"] --> B["⏰ Calculate Delta Time<br/>Apply Time Scale"]
    
    B --> C["Calculate Sun Position<br/>For current simulation time"]
    
    C --> D["For Each Active Satellite"]
    
    D --> E["Get TLE Data<br/>From TLEManager"]
    
    E --> F["Calculate Position<br/>Using SGP4 (PositionCalculator)"]
    
    F --> G["Generate Telemetry<br/>Power, Thermal, Attitude, Comms"]
    
    G --> H["Calculate Orbital Parameters<br/>Keplerian Elements"]
    
    H --> I["Update Satellite Data<br/>Position, Velocity, Telemetry"]
    
    I --> J{"More Satellites?"}
    J -->|Yes| D
    J -->|No| K["Emit Telemetry Update<br/>To All Connected Clients"]
    
    K --> L["Emit Frequency Update<br/>Performance Metrics"]
    
    L --> M{"Time for Orbital<br/>Path Update?"}
    M -->|Yes| N["🛸 Calculate Dynamic Paths<br/>For Visible Satellites"]
    M -->|No| O["⏱️ Schedule Next Update"]
    
    N --> P["Emit Orbital Paths<br/>To All Connected Clients"]
    P --> O
    
    O --> A
    
    subgraph "WebSocket Events"
        Q["simulationState"]
        R["telemetryUpdate"]
        S["orbitalPathsUpdate"]
        T["frequencyUpdate"]
    end
    
    K -.-> R
    L -.-> T
    P -.-> S
    
    subgraph "Failure Injection"
        U["System Failures<br/>Power, Thermal, Attitude, Comms"]
        V["Applied During<br/>Telemetry Generation"]
    end
    
    G -.-> V
    U -.-> V
```

## WebSocket API

### Communication Events

```mermaid
graph LR
    subgraph "Frontend Client"
        A["React App<br/>WebSocket Client"]
    end
    
    subgraph "Backend Server"
        B["Socket.IO Server<br/>index.ts"]
    end
    
    subgraph "Client → Server Events"
        C1["setTimeScale"]
        C2["setUpdateRate"]
        C3["toggleSimulation"]
        C4["resetSimulation"]
        C5["selectSatellite"]
        C6["toggleRealTime"]
        C7["followSatellite"]
        C8["toggleOrbitalPath"]
        C9["setOrbitalPathOrbits"]
        C10["setOrbitalPathResolution"]
        C11["toggleSatelliteVisibility"]
        C12["updateTLEs"]
        C13["checkTLEAges"]
        C14["createTLE"]
        C15["updateTLE"]
        C16["deleteTLE"]
        C17["toggleTLEActive"]
        C18["validateTLE"]
        C19["syncActiveTLEs"]
        C20["getCelestrakCategories"]
        C21["importTLEs"]
        C22["injectFailure"]
        C23["removeFailure"]
    end
    
    subgraph "Server → Client Events"
        S1["simulationState"]
        S2["telemetryUpdate"]
        S3["orbitalPathsUpdate"]
        S4["frequencyUpdate"]
        S5["tleUpdateStatus"]
        S6["tleAgeStatus"]
        S7["tleManagementUpdate"]
        S8["tleValidationResult"]
        S9["celestrakCategoriesUpdate"]
    end
    
    A -->|Commands| C1
    A -->|Commands| C2
    A -->|Commands| C3
    A -->|Commands| C4
    A -->|Commands| C5
    A -->|Commands| C6
    A -->|Commands| C7
    A -->|Commands| C8
    A -->|Commands| C9
    A -->|Commands| C10
    A -->|Commands| C11
    A -->|Commands| C12
    A -->|Commands| C13
    A -->|Commands| C14
    A -->|Commands| C15
    A -->|Commands| C16
    A -->|Commands| C17
    A -->|Commands| C18
    A -->|Commands| C19
    A -->|Commands| C20
    A -->|Commands| C21
    A -->|Commands| C22
    A -->|Commands| C23
    
    C1 --> B
    C2 --> B
    C3 --> B
    C4 --> B
    C5 --> B
    C6 --> B
    C7 --> B
    C8 --> B
    C9 --> B
    C10 --> B
    C11 --> B
    C12 --> B
    C13 --> B
    C14 --> B
    C15 --> B
    C16 --> B
    C17 --> B
    C18 --> B
    C19 --> B
    C20 --> B
    C21 --> B
    C22 --> B
    C23 --> B
    
    B -->|Real-time Data| S1
    B -->|Real-time Data| S2
    B -->|Real-time Data| S3
    B -->|Real-time Data| S4
    B -->|Real-time Data| S5
    B -->|Real-time Data| S6
    B -->|Real-time Data| S7
    B -->|Real-time Data| S8
    B -->|Real-time Data| S9
    
    S1 --> A
    S2 --> A
    S3 --> A
    S4 --> A
    S5 --> A
    S6 --> A
    S7 --> A
    S8 --> A
    S9 --> A
```

## TLE Management Workflow

### TLE Lifecycle and Validation

```mermaid
stateDiagram-v2
    [*] --> Loading: System Start
    
    Loading --> Initialized: Load satellite-database.json
    Loading --> Error: Load Failed
    Error --> Fallback: Use TLE_DATA
    Fallback --> Initialized
    
    state Initialized {
        [*] --> ManagingTLEs
        
        state ManagingTLEs {
            [*] --> Idle
            
            Idle --> Validating: Validate TLE
            Validating --> Valid: Format & Checksum OK
            Validating --> Invalid: Format/Checksum Error
            Valid --> Idle
            Invalid --> Idle
            
            Idle --> Creating: Create New TLE
            Creating --> Validating
            
            Idle --> Updating: Update Existing TLE
            Updating --> Validating
            
            Idle --> Deleting: Delete TLE
            Deleting --> Idle: TLE Removed
            
            Idle --> Toggling: Toggle Active State
            Toggling --> Idle: State Changed
            
            Idle --> Syncing: Sync with Frontend
            Syncing --> Idle: Active TLEs Updated
        }
        
        ManagingTLEs --> UpdatingFromCelestrak: Periodic Update
        
        state UpdatingFromCelestrak {
            [*] --> FetchingCategories
            FetchingCategories --> FetchingTLEs: Get Celestrak Data
            FetchingTLEs --> ParsingData: Parse TLE Format
            ParsingData --> ValidatingBatch: Validate All TLEs
            ValidatingBatch --> UpdatingDatabase: All Valid
            ValidatingBatch --> Error: Validation Failed
            UpdatingDatabase --> BroadcastingUpdate: Database Updated
            BroadcastingUpdate --> [*]: Clients Notified
            Error --> [*]: Update Failed
        }
        
        UpdatingFromCelestrak --> ManagingTLEs: Update Complete
    }
    
    state "TLE Validation Process" as Validation {
        [*] --> CheckFormat: Line Count & Length
        CheckFormat --> CheckLine1: 3 Lines Present
        CheckFormat --> FormatError: Invalid Format
        
        CheckLine1 --> CheckLine2: Line 1 Valid
        CheckLine1 --> FormatError: Line 1 Invalid
        
        CheckLine2 --> CheckChecksum: Line 2 Valid
        CheckLine2 --> FormatError: Line 2 Invalid
        
        CheckChecksum --> ExtractData: Checksums Valid
        CheckChecksum --> ChecksumError: Checksums Invalid
        
        ExtractData --> ValidationSuccess: All Data Valid
        ExtractData --> DataError: Invalid Data Values
        
        ValidationSuccess --> [*]
        FormatError --> [*]
        ChecksumError --> [*]
        DataError --> [*]
    }
```

## Telemetry Generation Process

### Realistic Satellite Systems Simulation

```mermaid
flowchart TD
    A["🛰️ Satellite Position Update"] --> B["Determine Sunlight Exposure<br/>Eclipse Calculation"]
    
    B --> C["Power System Simulation"]
    C --> C1["Battery Level<br/>Charge/Discharge"]
    C --> C2["Solar Panel Output<br/>Based on Sun Angle"]
    C --> C3["Power Draw<br/>System Load"]
    
    C1 --> D["Thermal System Simulation"]
    C2 --> D
    C3 --> D
    
    D --> D1["Core Temperature<br/>Heat Generation & Dissipation"]
    D --> D2["Solar Panel Temperature<br/>Sun Exposure Effect"]
    D --> D3["Battery Temperature<br/>Charge/Discharge Heat"]
    
    D1 --> E["Attitude Control Simulation"]
    D2 --> E
    D3 --> E
    
    E --> E1["↩Roll, Pitch, Yaw<br/>Attitude Angles"]
    E --> E2["Angular Rate<br/>Rotation Speed"]
    E --> E3["Attitude Stability<br/>Control System Health"]
    
    E1 --> F["Communications Simulation"]
    E2 --> F
    E3 --> F
    
    F --> F1["Signal Strength<br/>Distance & Atmosphere"]
    F --> F2["Data Rate<br/>Link Quality"]
    F --> F3["Packet Loss<br/>Interference & Errors"]
    
    F1 --> G["Apply System Failures"]
    F2 --> G
    F3 --> G
    
    G --> G1{"Power Failure?"}
    G1 -->|Yes| H1["Reduce Battery<br/>Limit Solar Output"]
    G1 -->|No| I
    
    G --> G2{"Thermal Failure?"}
    G2 -->|Yes| H2["Overheat Systems<br/>Unstable Temperatures"]
    G2 -->|No| I
    
    G --> G3{"Attitude Failure?"}
    G3 -->|Yes| H3["Tumbling<br/>Loss of Control"]
    G3 -->|No| I
    
    G --> G4{"Comms Failure?"}
    G4 -->|Yes| H4["Signal Degradation<br/>High Packet Loss"]
    G4 -->|No| I
    
    H1 --> I["Complete Telemetry Package"]
    H2 --> I
    H3 --> I
    H4 --> I
    
    I --> J["Broadcast to Clients<br/>via SocketManager"]
    
    subgraph "Telemetry Data Structure"
        K["Power: battery, solar, voltage, draw<br/>Thermal: core, solar, battery temps<br/>Attitude: roll, pitch, yaw, rate<br/>Comms: signal, dataRate, packetLoss"]
    end
    
    I -.-> K
    
    subgraph "Realistic Variations"
        L["🎲 Random Noise<br/>Small variations"]
        M["📈 Trending Changes<br/>Gradual drift"]
        N["🔄 Periodic Patterns<br/>Orbital cycles"]
    end
    
    C -.-> L
    D -.-> M
    E -.-> N
```

## Key Technologies

- **Node.js**: Runtime environment
- **Express**: HTTP server framework
- **Socket.IO**: Real-time WebSocket communication
- **tle.js**: SGP4 orbital mechanics calculations
- **TypeScript**: Type-safe development
- **@sim-sat/shared**: Shared types and constants

## Performance Characteristics

- **Update Rate**: 60 FPS (configurable)
- **Time Scale**: Adjustable simulation speed
- **Concurrent Clients**: Multiple WebSocket connections supported
- **Orbital Path Updates**: Dynamic calculation every 1-5 seconds
- **TLE Updates**: Periodic updates from Celestrak (24-hour intervals)

## API Endpoints

### HTTP Endpoints

- `GET /health` - Health check with simulation status
- `GET /api/simulation/state` - Current simulation state

### WebSocket Events

See the WebSocket API diagram above for comprehensive event documentation.
