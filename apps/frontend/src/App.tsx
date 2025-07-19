import { useState, useEffect, useRef } from 'react';
import { BrowserRouter } from 'react-router-dom';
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
import { AppLayout } from './components/AppLayout';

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
      // console.log('🔄 Received simulation state update:', state);
      if (state.config) {
        // Only update following state from backend if user hasn't changed it recently
        const timeSinceLastChange = Date.now() - lastFollowingChangeRef.current;
        if (!followingSetByUserRef.current || timeSinceLastChange > 5000) {
          setConfig(prevConfig => ({
            ...prevConfig,
            ...state.config,
            isFollowing: state.config.isFollowing ?? prevConfig.isFollowing
          }));
          setLocalFollowingState(state.config.isFollowing ?? false);
        } else {
          // Keep user's following state but update other config
          setConfig(prevConfig => ({
            ...prevConfig,
            ...state.config,
            isFollowing: localFollowingState
          }));
        }
      }
      
      if (state.failures) {
        setFailures(new Set(state.failures));
      }
    });

    newSocket.on(SOCKET_EVENTS.FREQUENCY_UPDATE, (data) => {
      // console.log('📊 Received frequency update:', data);
      setFrequencyData(data);
    });

    // Clean up socket connection on unmount
    return () => {
      newSocket.close();
    };
  }, [initialDataLoaded, localFollowingState]); // Add dependencies for useEffect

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
    <BrowserRouter>
      <AppLayout
        socket={socket}
        satellites={satellites}
        orbitalPaths={orbitalPaths}
        config={config}
        selectedSatellite={selectedSatellite}
        sunPosition={sunPosition}
        failures={failures}
        frequencyData={frequencyData}
        isConnected={isConnected}
        onConfigChange={handleConfigChange}
        onFailureToggle={handleFailureToggle}
        onReset={handleReset}
        onRealTime={handleRealTime}
        onToggleSatelliteVisibility={handleToggleSatelliteVisibility}
      />
    </BrowserRouter>
  );
}

export default App;
