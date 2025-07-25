# Frontend Architecture Documentation

## Overview

The satellite simulation frontend is a modern React application built with TypeScript, featuring real-time 3D visualization, comprehensive telemetry displays, and satellite management interfaces. It provides an intuitive user interface for controlling and monitoring satellite simulations with WebGL-powered 3D graphics and real-time data streaming.

## System Architecture

### High-Level Architecture

```mermaid
graph TB
    subgraph "Entry Point"
        A["main.tsx<br/>React Root"]
        B["App.tsx<br/>App Wrapper + PreferencesProvider"]
        C["AppContent<br/>Main Application Logic"]
    end
    
    subgraph "Routing & Layout"
        D["BrowserRouter<br/>React Router"]
        E["LandingPage<br/>Connection Loading"]
        F["MainLayout<br/>Sidebar + Routes"]
        G["Sidebar<br/>Navigation Menu"]
    end
    
    subgraph "Route Components"
        H1["DashboardPage<br/>Main 3D View + Panels"]
        H2["TelemetryPage<br/>Detailed Telemetry Charts"]
        H3["TLEManagementPage<br/>Satellite Database Management"]
        H4["SatelliteViewerPage<br/>3D Satellite Models"]
    end
    
    subgraph "Feature Components"
        I1["GlobeVisualization<br/>3D Earth + Satellites"]
        I2["TelemetryPanel<br/>Live System Data"]
        I3["OrbitalDataPanel<br/>Orbital Parameters"]
        I4["SimulatorControls<br/>Simulation Settings"]
        I5["SatelliteSelector<br/>Satellite Picker"]
        I6["SatelliteDatabase<br/>TLE Table Management"]
    end
    
    subgraph "Custom Hooks"
        J1["useGlobeData<br/>3D Scene Management"]
        J2["useTelemetryHistory<br/>Telemetry Time Series"]
        J3["useSystemHealth<br/>Health Status Logic"]
        J4["useGlobeShader<br/>Day/Night Cycle"]
        J5["useFollowMode<br/>Camera Following"]
    end
    
    subgraph "State Management"
        K1["PreferencesContext<br/>UI Settings Persistence"]
        K2["Local State<br/>Component State"]
        K3["Socket.IO<br/>Backend Communication"]
    end
    
    subgraph "External Libraries"
        L1["react-globe.gl<br/>3D Earth Visualization"]
        L2["Three.js<br/>3D Graphics Engine"]
        L3["Socket.IO Client<br/>Real-time Communication"]
        L4["React Router<br/>Client-side Routing"]
    end
    
    A --> B
    B --> C
    C --> D
    C --> E
    D --> F
    F --> G
    F --> H1
    F --> H2
    F --> H3
    F --> H4
    
    H1 --> I1
    H1 --> I2
    H1 --> I3
    H1 --> I4
    H1 --> I5
    H3 --> I6
    
    I1 --> J1
    I1 --> J4
    I1 --> J5
    I2 --> J2
    I2 --> J3
    
    C --> K1
    C --> K2
    C --> K3
    
    I1 --> L1
    L1 --> L2
    C --> L3
    D --> L4
```

### Component Details

- **main.tsx**: React application entry point with StrictMode
- **App.tsx**: Application wrapper providing PreferencesContext
- **AppContent**: Main application logic with Socket.IO and state management
- **MainLayout**: Layout container with sidebar and route rendering
- **GlobeVisualization**: 3D Earth visualization with satellites and orbital paths
- **TelemetryPanel**: Real-time telemetry display with system health monitoring
- **OrbitalDataPanel**: Orbital parameters and simulation controls
- **PreferencesContext**: Persistent user preferences with localStorage

## Component Structure

```mermaid
classDiagram
    class App {
        +PreferencesProvider: Context
        +render() AppContent
    }
    
    class AppContent {
        -socket: Socket
        -satellites: Map~string, SatelliteData~
        -orbitalPaths: OrbitalPath[]
        -config: SimulationConfig
        -failures: Set~string~
        -tleState: TLEManagementState
        -isConnected: boolean
        +handleConfigChange(config: Partial~SimulationConfig~) void
        +handleFailureToggle(type: string) void
        +handleTleStateChange(state: TLEManagementState) void
        +render() BrowserRouter
    }
    
    class MainLayout {
        +socket: Socket
        +satellites: Map~string, SatelliteData~
        +config: SimulationConfig
        +selectedSatellite: SatelliteData
        +onConfigChange: Function
        +render() JSX.Element
    }
    
    class DashboardPage {
        +satellites: SatelliteData[]
        +orbitalPaths: OrbitalPath[]
        +selectedSatellite: SatelliteData
        +sunPosition: SunPosition
        +render() GridLayout
    }
    
    class GlobeVisualization {
        -globeRef: RefObject~GlobeMethods~
        -useGlobeShader: Hook
        -useGlobeControls: Hook
        -useGlobeData: Hook
        -useFollowMode: Hook
        +render() Globe
    }
    
    class TelemetryPanel {
        -useTelemetryHistory: Hook
        -useSystemHealth: Hook
        +satellite: SatelliteData
        +failures: Set~string~
        +render() TelemetrySystemCard[]
    }
    
    class OrbitalDataPanel {
        -useOrbitalData: Hook
        -useSystemFailures: Hook
        +satellite: SatelliteData
        +frequencyData: Object
        +render() OrbitalParametersCard
    }
    
    class SimulatorControls {
        -useSimulatorConfig: Hook
        -useFailureManagement: Hook
        +config: SimulationConfig
        +onConfigChange: Function
        +render() ControlCards
    }
    
    class SatelliteSelector {
        -useSatelliteList: Hook
        -useSatelliteActions: Hook
        +satellites: SatelliteData[]
        +selectedSatellite: SatelliteData
        +render() Popover
    }
    
    class PreferencesContext {
        -preferences: UserPreferences
        +updatePreference(key: string, value: any) void
        +updatePreferences(updates: Object) void
        +resetPreferences() void
    }
    
    class Sidebar {
        -useSidebarCollapsed: Hook
        +sidebarItems: SidebarItem[]
        +render() NavigationMenu
    }
    
    App --> AppContent
    AppContent --> MainLayout
    MainLayout --> DashboardPage
    MainLayout --> Sidebar
    DashboardPage --> GlobeVisualization
    DashboardPage --> TelemetryPanel
    DashboardPage --> OrbitalDataPanel
    MainLayout --> SimulatorControls
    MainLayout --> SatelliteSelector
    App ..> PreferencesContext : provides
    AppContent ..> PreferencesContext : uses
```

## Data Flow

### State Management Flow

```mermaid
flowchart TD
    A["App Initialization"] --> B["🔌 Socket.IO Connection<br/>to Backend"]
    
    B --> C["Socket Event Handlers<br/>Setup"]
    
    C --> D["Initial Data Load<br/>Satellite Database"]
    
    D --> E{"Connected &<br/>Data Loaded?"}
    E -->|No| F["LandingPage<br/>Loading Screen"]
    E -->|Yes| G["MainLayout<br/>Full Application"]
    
    G --> H["Real-time Data Flow"]
    
    H --> I["Backend Events"]
    I --> I1["telemetryUpdate<br/>Satellite positions & telemetry"]
    I --> I2["orbitalPathsUpdate<br/>Orbital path coordinates"]
    I --> I3["simulationState<br/>Config & failure states"]
    I --> I4["frequencyUpdate<br/>Performance metrics"]
    
    I1 --> J["Update Satellites Map<br/>setSatellites()"]
    I2 --> K["Update Orbital Paths<br/>setOrbitalPaths()"]
    I3 --> L["Update Config & Failures<br/>setConfig(), setFailures()"]
    I4 --> M["Update Performance Data<br/>setFrequencyData()"]
    
    J --> N["Component Re-renders"]
    K --> N
    L --> N
    M --> N
    
    N --> O["GlobeVisualization<br/>3D Scene Update"]
    N --> P["TelemetryPanel<br/>Charts Update"]
    N --> Q["OrbitalDataPanel<br/>Parameters Update"]
    
    subgraph "User Interactions"
        R1["Simulator Controls<br/>Time scale, Update rate"]
        R2["Satellite Selection<br/>Choose active satellite"]
        R3["View Controls<br/>Follow mode, Orbital paths"]
        R4["Failure Injection<br/>System failures"]
        R5["TLE Management<br/>Add/Edit/Delete satellites"]
    end
    
    R1 --> S["Emit to Backend"]
    R2 --> S
    R3 --> S
    R4 --> S
    R5 --> S
    
    S --> S1["setTimeScale, setUpdateRate"]
    S --> S2["selectSatellite"]
    S --> S3["followSatellite, toggleOrbitalPath"]
    S --> S4["injectFailure, removeFailure"]
    S --> S5["createTLE, updateTLE, deleteTLE"]
    
    subgraph "State Persistence"
        T1["PreferencesContext<br/>UI Settings in localStorage"]
        T2["User Preferences<br/>Time scale, Follow mode, etc."]
    end
    
    R1 --> T1
    R2 --> T1
    R3 --> T1
    T1 --> T2
    
    subgraph "Component State Patterns"
        U1["Custom Hooks<br/>Feature-specific logic"]
        U2["Memoization<br/>Performance optimization"]
        U3["Local State<br/>Component-specific data"]
    end
    
    N --> U1
    U1 --> U2
    U2 --> U3
```

## Routing Architecture

### Route Structure and Component Composition

```mermaid
graph LR
    subgraph "Routing Structure"
        A["BrowserRouter<br/>React Router Root"]
        B["MainLayout<br/>Layout Container"]
        C["Routes<br/>Route Definitions"]
    end
    
    subgraph "Route Pages"
        D1["/<br/>DashboardPage"]
        D2["/telemetry<br/>TelemetryPage"]
        D3["/tle-management<br/>TLEManagementPage"]
        D4["/satellites<br/>SatelliteViewerPage"]
    end
    
    subgraph "Layout Components"
        E1["Sidebar<br/>Navigation Menu"]
        E2["SimulatorControls<br/>Global Controls"]
        E3["SatelliteSelector<br/>Satellite Picker"]
    end
    
    subgraph "Dashboard Layout"
        F1["Left Panel<br/>TelemetryPanel"]
        F2["Center Panel<br/>GlobeVisualization"]
        F3["Right Panel<br/>OrbitalDataPanel"]
    end
    
    subgraph "TelemetryPage Layout"
        G1["Telemetry Charts<br/>Detailed Views"]
        G2["System Health<br/>Status Indicators"]
        G3["Historical Data<br/>Time Series"]
    end
    
    subgraph "TLE Management Layout"
        H1["Satellite Database<br/>Table View"]
        H2["TLE Editor<br/>Add/Edit Forms"]
        H3["Bulk Operations<br/>Import/Export"]
    end
    
    subgraph "Satellite Viewer Layout"
        I1["3D Satellite Model<br/>Detailed View"]
        I2["Model Controls<br/>Rotation/Zoom"]
        I3["Satellite Info<br/>Technical Details"]
    end
    
    A --> B
    B --> C
    B --> E1
    B --> E2
    B --> E3
    
    C --> D1
    C --> D2
    C --> D3
    C --> D4
    
    D1 --> F1
    D1 --> F2
    D1 --> F3
    
    D2 --> G1
    D2 --> G2
    D2 --> G3
    
    D3 --> H1
    D3 --> H2
    D3 --> H3
    
    D4 --> I1
    D4 --> I2
    D4 --> I3
    
    subgraph "Shared Components"
        J1["UI Components<br/>Button, Card, etc."]
        J2["Charts<br/>MultiLineChart, Sparkline"]
        J3["Frequency Display<br/>Performance Metrics"]
    end
    
    F1 --> J1
    F2 --> J1
    F3 --> J1
    G1 --> J2
    F3 --> J3
```

## Custom Hooks Architecture

### Hook Categories and Patterns

```mermaid
graph TB
    subgraph "Hook Categories"
        A1["Visualization Hooks<br/>3D Graphics & Interaction"]
        A2["Data Management Hooks<br/>State & History"]
        A3["Configuration Hooks<br/>Settings & Preferences"]
        A4["Communication Hooks<br/>Backend Integration"]
    end
    
    subgraph "GlobeVisualization Hooks"
        B1["useGlobeData<br/>• Satellite objects transformation<br/>• Orbital path data processing<br/>• Visibility filtering"]
        B2["useGlobeShader<br/>• Day/night cycle shader<br/>• Earth material management<br/>• Sun position tracking"]
        B3["useGlobeControls<br/>• Camera controls setup<br/>• User interaction detection<br/>• Orbit controls management"]
        B4["useFollowMode<br/>• Camera following logic<br/>• Smooth satellite tracking<br/>• Auto-follow on selection"]
        B5["useSatelliteRenderer<br/>• 3D satellite models<br/>• Selection highlighting<br/>• Animation management"]
    end
    
    subgraph "Telemetry Hooks"
        C1["useTelemetryHistory<br/>• Time series data storage<br/>• Historical data buffering<br/>• Chart data preparation"]
        C2["useSystemHealth<br/>• Health status calculation<br/>• Threshold monitoring<br/>• Color coding logic"]
        C3["useChartDimensions<br/>• Responsive chart sizing<br/>• Container size tracking<br/>• Aspect ratio management"]
        C4["useChartScales<br/>• Data scaling functions<br/>• Axis range calculation<br/>• Time-based scaling"]
    end
    
    subgraph "Configuration Hooks"
        D1["useSimulatorConfig<br/>• Simulation parameter management<br/>• Backend sync coordination<br/>• Preference persistence"]
        D2["useFailureManagement<br/>• System failure state<br/>• Failure injection logic<br/>• Status indicators"]
        D3["useCompactControls<br/>• UI layout adaptation<br/>• Control visibility<br/>• Mobile responsiveness"]
    end
    
    subgraph "Table & Database Hooks"
        E1["useTableState<br/>• Sorting & filtering state<br/>• Pagination management<br/>• Search functionality"]
        E2["useTableActions<br/>• CRUD operations<br/>• Selection management<br/>• Bulk actions"]
        E3["useTableData<br/>• Data transformation<br/>• Virtual scrolling<br/>• Performance optimization"]
    end
    
    subgraph "Satellite Management Hooks"
        F1["useSatelliteList<br/>• Satellite enumeration<br/>• Active satellite filtering<br/>• Search & sorting"]
        F2["useSatelliteActions<br/>• Selection handling<br/>• Visibility toggling<br/>• Configuration updates"]
        F3["useSatelliteStatus<br/>• Connection status<br/>• Health indicators<br/>• Real-time updates"]
    end
    
    subgraph "Preferences & Context Hooks"
        G1["usePreferences<br/>• Settings persistence<br/>• localStorage management<br/>• Preference synchronization"]
        G2["useSelectedSatellite<br/>• Current selection state<br/>• Selection change handling"]
        G3["useIsFollowing<br/>• Camera follow state<br/>• Follow mode persistence"]
        G4["useShowPaths<br/>• Orbital path visibility<br/>• Path display settings"]
    end
    
    A1 --> B1
    A1 --> B2
    A1 --> B3
    A1 --> B4
    A1 --> B5
    
    A2 --> C1
    A2 --> C2
    A2 --> C3
    A2 --> C4
    A2 --> E1
    A2 --> E2
    A2 --> E3
    
    A3 --> D1
    A3 --> D2
    A3 --> D3
    A3 --> G1
    A3 --> G2
    A3 --> G3
    A3 --> G4
    
    A4 --> F1
    A4 --> F2
    A4 --> F3
    
    subgraph "Hook Design Patterns"
        H1["State Management<br/>useState, useReducer"]
        H2["Effect Management<br/>useEffect, useLayoutEffect"]
        H3["Performance<br/>useMemo, useCallback"]
        H4["Ref Management<br/>useRef, forwardRef"]
    end
    
    B1 --> H1
    C1 --> H2
    D1 --> H3
    B3 --> H4
```

## WebSocket Communication

### Real-time Communication Flow

```mermaid
sequenceDiagram
    participant F as Frontend App
    participant S as Socket.IO Client
    participant B as Backend Server
    participant Sim as SatelliteSimulator
    
    Note over F,Sim: Application Initialization
    
    F->>S: Initialize Socket Connection
    S->>B: connect event
    B->>S: connection established
    S->>F: setIsConnected(true)
    
    F->>S: Load satellite database
    F->>F: Initialize TLE state
    F->>S: syncActiveTLEs(activeItems)
    S->>B: syncActiveTLEs event
    B->>Sim: Sync active satellites
    
    Note over F,Sim: Real-time Data Flow
    
    loop Every ~16ms (60 FPS)
        Sim->>B: Simulation update complete
        B->>S: telemetryUpdate event
        S->>F: Update satellites map
        F->>F: Re-render components
        
        Sim->>B: Orbital paths calculated
        B->>S: orbitalPathsUpdate event
        S->>F: Update orbital paths
        F->>F: Update 3D visualization
    end
    
    loop Every ~1 second
        Sim->>B: Performance metrics
        B->>S: frequencyUpdate event
        S->>F: Update frequency display
        
        Sim->>B: Simulation state change
        B->>S: simulationState event
        S->>F: Update config & failures
    end
    
    Note over F,Sim: User Interactions
    
    F->>F: User changes time scale
    F->>S: setTimeScale(value)
    S->>B: setTimeScale event
    B->>Sim: Update time scale
    Sim->>Sim: Apply new time scale
    
    F->>F: User selects satellite
    F->>S: selectSatellite(name)
    S->>B: selectSatellite event
    B->>Sim: Set selected satellite
    Sim->>B: Updated simulation state
    B->>S: simulationState event
    S->>F: Update selected satellite
    
    F->>F: User toggles follow mode
    F->>S: followSatellite(true)
    S->>B: followSatellite event
    B->>Sim: Enable follow mode
    F->>F: Update camera controls
    
    F->>F: User injects failure
    F->>S: injectFailure(type)
    S->>B: injectFailure event
    B->>Sim: Add system failure
    Sim->>B: Updated failure state
    B->>S: simulationState event
    S->>F: Update failure indicators
    
    Note over F,Sim: TLE Management
    
    F->>F: User creates new TLE
    F->>S: createTLE(data)
    S->>B: createTLE event
    B->>Sim: Validate & create TLE
    Sim->>B: TLE validation result
    B->>S: tleValidationResult event
    S->>F: Show validation feedback
    
    alt TLE Valid
        B->>S: tleManagementUpdate event
        S->>F: Update TLE state
        F->>F: Refresh satellite list
    else TLE Invalid
        S->>F: Show error message
    end
    
    F->>F: User requests TLE update
    F->>S: updateTLEs()
    S->>B: updateTLEs event
    B->>Sim: Fetch from Celestrak
    Sim->>B: TLE update complete
    B->>S: tleUpdateStatus event
    S->>F: Show update notification
    
    Note over F,Sim: Error Handling
    
    S-->>F: Connection lost
    F->>F: Show LandingPage
    F->>F: Attempt reconnection
    
    S->>B: Connection restored
    B->>S: Send initial state
    S->>F: Resume normal operation
```

## Dashboard Component Composition

### Main Dashboard Layout and Data Flow

```mermaid
flowchart TD
    A["🖥️ DashboardPage<br/>Main Grid Layout"] --> B["📊 Left Panel<br/>TelemetryPanel"]
    A --> C["Center Panel<br/>GlobeVisualization"]
    A --> D["Right Panel<br/>OrbitalDataPanel"]
    
    subgraph "TelemetryPanel Composition"
        B --> B1["Power System Card<br/>Battery, Solar, Voltage"]
        B --> B2["Thermal System Card<br/>Core, Solar, Battery Temps"]
        B --> B3["Attitude Control Card<br/>Roll, Pitch, Yaw"]
        B --> B4["Communications Card<br/>Signal, Data Rate, Packet Loss"]
        
        B1 --> B5["TelemetryMetric<br/>Individual Value Display"]
        B2 --> B5
        B3 --> B5
        B4 --> B5
        
        B5 --> B6["Sparkline Charts<br/>Mini Time Series"]
        B5 --> B7["Status Indicators<br/>Health Color Coding"]
    end
    
    subgraph "GlobeVisualization Composition"
        C --> C1["Globe Component<br/>react-globe.gl"]
        C --> C2["Satellite Objects<br/>3D Satellite Models"]
        C --> C3["Orbital Paths<br/>Dynamic Path Lines"]
        C --> C4["Day/Night Shader<br/>Custom Earth Material"]
        
        C1 --> C5["Camera Controls<br/>Orbit Controls"]
        C2 --> C6["Selection Highlighting<br/>Glow Effects"]
        C3 --> C7["Path Styling<br/>Color & Animation"]
        C4 --> C8["Sun Position<br/>Real-time Lighting"]
        
        C5 --> C9["Follow Mode<br/>Auto Camera Tracking"]
        C6 --> C10["Satellite Interaction<br/>Click Selection"]
    end
    
    subgraph "OrbitalDataPanel Composition"
        D --> D1["Current Position Card<br/>Lat, Lng, Alt"]
        D --> D2["Orbital Parameters Card<br/>Keplerian Elements"]
        D --> D3["Anomaly Angles Card<br/>True, Mean, Eccentric"]
        D --> D4["System Failures Card<br/>Failure Injection Controls"]
        D --> D5["Frequency Display<br/>Performance Metrics"]
        
        D1 --> D6["Coordinate Display<br/>Formatted Values"]
        D2 --> D7["Orbital Metrics<br/>Period, Apogee, Perigee"]
        D4 --> D8["Failure Buttons<br/>Toggle System Failures"]
        D5 --> D9["Real-time FPS<br/>Update Rate Display"]
    end
    
    subgraph "Data Flow Patterns"
        E1["Socket Events<br/>Real-time Updates"] --> E2["🔄 State Updates<br/>Component Re-renders"]
        E2 --> E3["UI Updates<br/>Visual Changes"]
        
        E4["User Interactions<br/>Clicks, Controls"] --> E5["📤 Backend Commands<br/>Socket Emissions"]
        E5 --> E6["Simulation Changes<br/>Backend Processing"]
        E6 --> E1
    end
    
    subgraph "Performance Optimizations"
        F1["React.memo<br/>Component Memoization"]
        F2["useMemo<br/>Expensive Calculations"]
        F3["useCallback<br/>Event Handler Stability"]
        F4["Lazy Loading<br/>Code Splitting"]
        
        B --> F1
        C --> F2
        D --> F3
    end
    
    subgraph "Responsive Design"
        G1["📱 Mobile Layout<br/>Stack Panels Vertically"]
        G2["💻 Desktop Layout<br/>Three Column Grid"]
        G3["🎚️ Compact Controls<br/>Collapsible Sidebar"]
        
        A --> G1
        A --> G2
        A --> G3
    end
    
    E1 --> B
    E1 --> C
    E1 --> D
    
    E4 --> B8["TelemetryControls<br/>System Control Buttons"]
    E4 --> C11["Globe Interactions<br/>Zoom, Pan, Select"]
    E4 --> D10["Failure Controls<br/>Inject/Remove Failures"]
```

## Key Technologies

- **React 19**: Modern React with concurrent features
- **TypeScript**: Type-safe development environment
- **Vite**: Fast development build tool
- **React Router**: Client-side routing and navigation
- **Socket.IO Client**: Real-time WebSocket communication
- **react-globe.gl**: 3D Earth visualization library
- **Three.js**: 3D graphics rendering engine
- **Tailwind CSS**: Utility-first CSS framework
- **@tabler/icons**: Modern icon library
- **usehooks-ts**: TypeScript-first React hooks

## State Management Strategy

### PreferencesContext

Persistent user preferences stored in localStorage:
- Simulation settings (time scale, update rate)
- UI preferences (sidebar collapsed, follow mode)
- Orbital path display settings
- Selected satellite and view position

### Local Component State

Component-specific state management:
- Real-time telemetry data
- Socket connection status
- 3D scene objects and materials
- Form inputs and validation states

### Socket.IO Integration

Real-time state synchronization:
- Bi-directional communication with backend
- Event-driven state updates
- Error handling and reconnection logic

## Architecture Patterns

### Component Organization

- **Feature-based structure**: Components grouped by functionality
- **Custom hooks**: Reusable logic extracted into hooks
- **Composition over inheritance**: Components composed of smaller parts
- **Separation of concerns**: UI, logic, and data layers separated

### Accessibility

- **Keyboard navigation**: Full keyboard support for all interactions
- **Focus management**: Proper focus handling in 3D environment 