import { useState, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import type { 
  SatelliteData, 
  SimulationConfig, 
  ServerToClientEvents, 
  ClientToServerEvents,
  OrbitalPath,
  SunPosition 
} from '@sim-sat/shared';
import { DEFAULT_CONFIG, SOCKET_EVENTS } from '@sim-sat/shared';
import { GlobeVisualization } from './components/GlobeVisualization';
import { TelemetryPanel } from './components/TelemetryPanel';
import { SimulatorControls } from './components/SimulatorControls';
import { SatelliteSelector } from './components/SatelliteSelector';
import { FrequencyDisplay } from './components/FrequencyDisplay';
import { TLEManager } from './components/TLEManager';

function App() {
  const [socket, setSocket] = useState<Socket<ServerToClientEvents, ClientToServerEvents> | null>(null);
  const [satellites, setSatellites] = useState<Map<string, SatelliteData>>(new Map());
  const [orbitalPaths, setOrbitalPaths] = useState<OrbitalPath[]>([]);
  const [config, setConfig] = useState<SimulationConfig>(DEFAULT_CONFIG);
  // Local following state that's more resilient to backend resets
  const [localFollowingState, setLocalFollowingState] = useState<boolean>(false);
  const [failures, setFailures] = useState<Set<string>>(new Set());
  const [frequencyData, setFrequencyData] = useState({ actualFreq: 0, dataPoints: 0, simTime: '--' });
  const [isConnected, setIsConnected] = useState(false);
  const [initialDataLoaded, setInitialDataLoaded] = useState(false);
  const [sunPosition, setSunPosition] = useState<SunPosition | null>(null);
  
  // Track when we manually set following mode to avoid backend overrides
  const followingSetByUserRef = useRef<boolean>(false);
  const lastFollowingChangeRef = useRef<number>(0);

  // Initialize socket connection
  useEffect(() => {
    const newSocket = io('http://localhost:3001');
    setSocket(newSocket);

    newSocket.on('connect', () => {
      console.log('Connected to simulation backend');
      setIsConnected(true);
    });

    newSocket.on('disconnect', () => {
      console.log('Disconnected from simulation backend');
      setIsConnected(false);
    });

    newSocket.on(SOCKET_EVENTS.TELEMETRY_UPDATE, (data) => {
      // console.log('📡 Received telemetry update:', data.satellites.length, 'satellites');
      const satelliteMap = new Map<string, SatelliteData>();
      data.satellites.forEach((sat: any) => {
        satelliteMap.set(sat.name, sat);
      });
      setSatellites(satelliteMap);
      
      // Update sun position for day/night cycle
      if (data.sunPosition) {
        setSunPosition(data.sunPosition);
        // console.log('☀️ Sun position updated:', data.sunPosition);
      }
      
      // Mark initial data as loaded when we receive satellites
      if (!initialDataLoaded && data.satellites.length > 0) {
        // console.log('✅ Initial satellite data loaded, enabling globe rendering');
        setInitialDataLoaded(true);
      }
    });

    newSocket.on(SOCKET_EVENTS.ORBITAL_PATHS_UPDATE, (data) => {
      // console.log('🔄 Received dynamic orbital paths update:', data.orbitalPaths.length, 'satellites');
      // data.orbitalPaths.forEach((path: OrbitalPath) => {
      //   console.log(`  - ${path.name}: ${path.coords.length} points (dynamic segment)`);
      // });
      setOrbitalPaths(data.orbitalPaths);
      // console.log('🎯 Dynamic orbital paths updated, rendering centered on satellites');
    });

    newSocket.on(SOCKET_EVENTS.SIMULATION_STATE, (state) => {
      if (state.config) {
        // Only update following state from backend if it wasn't recently set by user
        const timeSinceUserChange = Date.now() - lastFollowingChangeRef.current;
        const shouldOverrideFollowing = !followingSetByUserRef.current || timeSinceUserChange > 5000; // 5 second grace period
        
        if (shouldOverrideFollowing && state.config.isFollowing !== localFollowingState) {
          console.log('🔄 Backend override following state:', state.config.isFollowing);
          setLocalFollowingState(state.config.isFollowing);
        }
        
        // Update other config without overriding following state if recently changed by user
        setConfig(prevConfig => ({
          ...state.config,
          isFollowing: shouldOverrideFollowing ? state.config.isFollowing : prevConfig.isFollowing
        }));
      }
      if (state.failures) {
        // Handle failures array/set properly
        const failuresArray = Array.isArray(state.failures) ? state.failures : Array.from(state.failures || []);
        setFailures(new Set(failuresArray));
      }
    });

    newSocket.on(SOCKET_EVENTS.FREQUENCY_UPDATE, (data) => {
      setFrequencyData(data);
    });

    return () => {
      newSocket.close();
    };
  }, [localFollowingState]);

  // Sync local following state with config
  useEffect(() => {
    setConfig(prevConfig => ({
      ...prevConfig,
      isFollowing: localFollowingState
    }));
  }, [localFollowingState]);

  // Reset user following flag after some time
  useEffect(() => {
    if (followingSetByUserRef.current) {
      const timeout = setTimeout(() => {
        followingSetByUserRef.current = false;
        // console.log('🔄 Reset user following flag - backend can now override');
      }, 10000); // 10 seconds
      
      return () => clearTimeout(timeout);
    }
  }, [localFollowingState]);

  const handleConfigChange = (newConfig: Partial<SimulationConfig>) => {
    if (!socket) return;

    if (newConfig.timeScale !== undefined) {
      socket.emit('setTimeScale', newConfig.timeScale);
    }
    if (newConfig.updateRate !== undefined) {
      socket.emit('setUpdateRate', newConfig.updateRate);
    }
    if (newConfig.isRunning !== undefined && newConfig.isRunning !== config.isRunning) {
      socket.emit('toggleSimulation');
    }
    if (newConfig.selectedSatellite !== undefined && newConfig.selectedSatellite !== null) {
      socket.emit('selectSatellite', newConfig.selectedSatellite);
    }
    if (newConfig.isFollowing !== undefined) {
      console.log('🎯 User toggled following mode:', newConfig.isFollowing);
      
      // Set flags to prevent backend override
      followingSetByUserRef.current = true;
      lastFollowingChangeRef.current = Date.now();
      
      // Update local state immediately for responsive UI
      setLocalFollowingState(newConfig.isFollowing);
      
      // Also send to backend
      socket.emit('followSatellite', newConfig.isFollowing);
    }
    if (newConfig.showPaths !== undefined) {
      // console.log('🔄 Toggling orbital paths:', newConfig.showPaths);
      socket.emit('toggleOrbitalPath', newConfig.showPaths);
    }
    if (newConfig.orbitalPathOrbits !== undefined) {
      console.log('🛰️ User changed orbital path orbits:', newConfig.orbitalPathOrbits);
      socket.emit('setOrbitalPathOrbits', newConfig.orbitalPathOrbits);
    }
    if (newConfig.orbitalPathResolution !== undefined) {
      console.log('🛰️ User changed orbital path resolution:', newConfig.orbitalPathResolution);
      socket.emit('setOrbitalPathResolution', newConfig.orbitalPathResolution);
    }
  };

  const handleFailureToggle = (type: string) => {
    if (!socket) return;

    if (failures.has(type)) {
      socket.emit('removeFailure', type);
    } else {
      socket.emit('injectFailure', type);
    }
  };

  const handleReset = () => {
    if (socket) {
      socket.emit('resetSimulation');
      // Reset local following state on simulation reset
      setLocalFollowingState(false);
      followingSetByUserRef.current = false;
    }
  };

  const handleRealTime = () => {
    if (socket) {
      socket.emit('toggleRealTime');
    }
  };

  const handleToggleSatelliteVisibility = (name: string, visible: boolean) => {
    if (!socket) return;
    
    // console.log(`🔘 Toggling visibility for ${name}: ${visible}`);
    socket.emit('toggleSatelliteVisibility', name, visible);
  };

  const selectedSatellite = config.selectedSatellite ? satellites.get(config.selectedSatellite) || null : null;

  if (!isConnected || !initialDataLoaded) {
    return (
      <div className="fixed inset-0 bg-background flex flex-col items-center justify-center z-50">
        <div className="flex flex-col items-center space-y-8 p-8">
          <div className="text-6xl animate-pulse">🛰️</div>
          
          <div className="text-center space-y-2">
            <h1 className="text-2xl font-mono font-bold text-primary">
              SATELLITE CONTROL SYSTEM
            </h1>
            <p className="text-lg text-foreground font-mono">
              {!isConnected ? 'ESTABLISHING CONNECTION...' : 'LOADING ORBITAL DATA...'}
            </p>
          </div>
          
          <div className="w-80 h-2 bg-muted rounded-full overflow-hidden border border-border">
            <div 
              className={`h-full bg-primary rounded-full transition-all duration-500 ${
                isConnected ? 'w-3/4' : 'w-1/4'
              }`}
            />
          </div>
          
          <div className="text-center text-sm font-mono text-muted-foreground">
            <div className="flex items-center justify-center space-x-4">
              <span>{satellites.size} SATELLITES</span>
              <span>•</span>
              <span>{orbitalPaths.length} ORBITAL PATHS</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-screen bg-background overflow-hidden grid grid-rows-[60px_1fr] grid-cols-[320px_1fr_320px]">
      {/* Top Menu Bar */}
      <div className="col-span-3 bg-card border-b border-border flex items-center justify-between px-6">
        {/* Left side - Connection status */}
        <div className={`flex items-center space-x-2 px-3 py-1.5 rounded-md text-xs font-medium border ${
          isConnected 
            ? 'bg-green-500/10 border-green-500/30 text-green-400' 
            : 'bg-red-500/10 border-red-500/30 text-red-400'
        }`}>
          {isConnected ? '● CONNECTED' : '● DISCONNECTED'}
        </div>

        {/* Center - Simulator Controls and Satellite Selector */}
        <div className="flex items-center space-x-4">
          <SatelliteSelector 
            satellites={satellites}
            selectedSatellite={config.selectedSatellite}
            onSelect={(name) => handleConfigChange({ selectedSatellite: name })}
            onToggleVisibility={handleToggleSatelliteVisibility}
          />
          <SimulatorControls 
            config={config}
            onConfigChange={handleConfigChange}
            onReset={handleReset}
            onRealTime={handleRealTime}
            compact={true}
          />
        </div>

        {/* Right side - System info */}
        <div className="text-xs text-muted-foreground font-mono flex items-center space-x-4">
          <span>{satellites.size} SATELLITES • {orbitalPaths.length} PATHS</span>
          {config.isFollowing && selectedSatellite && (
            <div className="px-2 py-1 bg-primary/20 border border-primary/30 rounded text-primary">
              FOLLOWING {selectedSatellite.name}
            </div>
          )}
        </div>
      </div>

      {/* Left panel - Telemetry */}
      <div className="bg-card border-r border-border p-4 flex flex-col space-y-4 overflow-y-auto scrollbar-thin">
        <TelemetryPanel 
          satellite={selectedSatellite}
        />
        
        <FrequencyDisplay 
          frequencyData={frequencyData}
        />
        
        <TLEManager 
          socket={socket}
        />
      </div>

      {/* Center - Globe visualization */}
      <div className="relative bg-background overflow-hidden">
        <GlobeVisualization 
          satellites={Array.from(satellites.values())}
          orbitalPaths={orbitalPaths}
          config={config}
          selectedSatellite={selectedSatellite}
          sunPosition={sunPosition}
        />
      </div>

      {/* Right panel - Failures */}
      <div className="bg-card border-l border-border p-4 flex flex-col space-y-4 overflow-y-auto scrollbar-thin">
        {/* Failures Card */}
        <div className="mt-auto">
          <div className="bg-card border border-border rounded-lg p-4">
            <h3 className="text-foreground font-mono text-xs uppercase tracking-wider mb-3">
              System Failures
            </h3>
            <div className="space-y-2">
              {['power', 'thermal', 'comm'].map((type) => (
                <button
                  key={type}
                  onClick={() => handleFailureToggle(type)}
                  className={`w-full text-left px-3 py-2 rounded font-mono text-xs uppercase tracking-wider transition-colors ${
                    failures.has(type)
                      ? 'bg-destructive text-destructive-foreground'
                      : 'bg-muted text-muted-foreground hover:bg-muted/80'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
