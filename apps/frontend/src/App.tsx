import { useState, useEffect, useRef, useCallback } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { io, Socket } from 'socket.io-client';
import { useLocalStorage } from 'usehooks-ts';
import type { 
  SatelliteData, 
  SimulationConfig, 
  ServerToClientEvents, 
  ClientToServerEvents,
  OrbitalPath,
  SunPosition,
  TLEManagementState,
} from '@sim-sat/shared';
import { DEFAULT_CONFIG, SOCKET_EVENTS } from '@sim-sat/shared';
import { AppLayout } from './components/AppLayout/AppLayout';
import { loadSatelliteDatabase, convertToTLEItems } from '@sim-sat/shared';

// Empty initial state - will be populated from database
const EMPTY_TLE_STATE: TLEManagementState = {
  items: [],
  activeItems: [],
  lastSync: Date.now(),
  version: 1
};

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
  
  // TLE Management state - use regular state to avoid localStorage quota issues
  // Start empty, will be populated from database
  const [tleState, setTleState] = useState<TLEManagementState>(EMPTY_TLE_STATE);
  const [hasLoadedFullDatabase, setHasLoadedFullDatabase] = useState(false);
  
  // Store only user preferences in localStorage (much smaller)
  const [userTlePreferences, setUserTlePreferences] = useLocalStorage<{
    customTles: any[];
    activeCustomIds: string[]; // Now stores ALL active satellite IDs
    lastVersion: number;
  }>('sim-sat-user-preferences', {
    customTles: [],
    activeCustomIds: [],
    lastVersion: 0
  });

  // Load satellite database on startup  
  useEffect(() => {
    let isLoading = false; // Prevent multiple loads
    
    const initializeApp = async () => {
      if (isLoading) {
        console.log('🔄 Database already loading, skipping...');
        return;
      }
      
      isLoading = true;
      
      try {
        localStorage.removeItem('sim-sat-tle-management');
        console.log('🧹 Cleaned up old localStorage key to prevent quota issues');
      } catch (error) {
        console.log('ℹ️ Old localStorage key already clean');
      }

      console.log(`📋 User preferences available: ${userTlePreferences.customTles.length} custom TLEs, ${userTlePreferences.activeCustomIds.length} active satellites`);

      // Load satellite database immediately on app startup
      try {
        console.log('🔄 Loading satellite database on app startup...');
        const database = await loadSatelliteDatabase();
        const satellites = convertToTLEItems(database.satellites);
        
        // Default active satellites for first-time users
        const defaultActiveSatellites = new Set(['ISS (ZARYA)', 'NOAA-18', 'COSMOS-2543']);
        
        // Use saved active satellites if available, otherwise use defaults
        const savedActiveSatellites = new Set(userTlePreferences.activeCustomIds);
        console.log(`🔍 Saved active satellites:`, Array.from(savedActiveSatellites));
        console.log(`🔍 Default active satellites:`, Array.from(defaultActiveSatellites));
        
        // Check which satellites actually match the default names
        const matchingSatellites = satellites.filter(sat => defaultActiveSatellites.has(sat.name));
        console.log(`🔍 Found ${matchingSatellites.length} matching default satellites:`, matchingSatellites.map(s => s.name));
        
        const enhancedItems = satellites.map(sat => {
          const isActive = savedActiveSatellites.size > 0 
            ? savedActiveSatellites.has(sat.id)
            : defaultActiveSatellites.has(sat.name);
          
          return {
            ...sat,
            isActive,
            source: 'celestrak' as const,
            isDefault: false
          };
        });
        
        const activeItems = enhancedItems
          .filter(sat => sat.isActive)
          .map(sat => sat.id);
        
        console.log(`📊 Loaded ${enhancedItems.length} satellites with ${activeItems.length} active`);
        
        // Set the TLE state with the full database
        setTleState({
          items: enhancedItems,
          activeItems,
          lastSync: Date.now(),
          version: 1
        });
        
        setHasLoadedFullDatabase(true);
        setInitialDataLoaded(true); // Mark initial data as loaded so app can proceed
        console.log('✅ Satellite database loaded successfully on app startup');
        
      } catch (error) {
        console.error('❌ Failed to load satellite database on startup:', error);
      }
    };

    initializeApp();
  }, []); // Empty dependency - only run once on startup
  
  // Track when we manually set following mode to avoid backend overrides
  const followingSetByUserRef = useRef<boolean>(false);
  const lastFollowingChangeRef = useRef<number>(0);

  // Initialize socket connection
  useEffect(() => {
    // Connect to backend with environment variable support
    const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';
    const newSocket = io(BACKEND_URL);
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
      data.satellites.forEach((sat: SatelliteData) => {
        satelliteMap.set(sat.name, sat);
      });
      setSatellites(satelliteMap);
      
      // Update sun position for day/night cycle
      if (data.sunPosition) {
        setSunPosition(data.sunPosition);
        // console.log('☀️ Sun position updated:', data.sunPosition);
      }
      
      // Mark initial data as loaded when we receive satellites (if not already loaded from database)
      setInitialDataLoaded(prev => {
        if (!prev && data.satellites.length > 0) {
          console.log('✅ Initial satellite telemetry data loaded from backend');
          return true;
        }
        return prev;
      });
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
  }, []); // Remove dependencies that were causing the infinite loop

  // Debounced backend sync to prevent rapid fire requests
  useEffect(() => {
    if (!socket || !isConnected) return;
    
    const syncTimeout = setTimeout(() => {
      console.log(`🔄 Syncing ${tleState.activeItems.length} active TLEs with backend`);
      socket.emit('syncActiveTLEs', tleState.activeItems);
    }, 500); // 500ms debounce
    
    return () => clearTimeout(syncTimeout);
  }, [socket, isConnected, tleState.activeItems]);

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

  const handleTleStateChange = useCallback((newState: TLEManagementState, isFullDatabaseLoad = false) => {
    console.log(`🔄 TLE State Change: ${newState.items.length} satellites, ${newState.activeItems.length} active, isFullDB: ${isFullDatabaseLoad}`);
    
    setTleState(prevState => {
      console.log(`🔍 Previous state: ${prevState.items.length} satellites, ${prevState.activeItems.length} active`);
      return newState;
    });
    
    // Mark that we've loaded the full database if this is a full load
    if (isFullDatabaseLoad && newState.items.length > 1000) {
      setHasLoadedFullDatabase(true);
      console.log(`🔒 Marked full database as loaded (${newState.items.length} satellites)`);
    }
    
    // Save user preferences: custom TLEs and ALL active satellite IDs
    const customTles = newState.items.filter(item => item.source === 'manual');
    
    // Save ALL active satellite IDs, not just custom ones
    const allActiveIds = newState.activeItems;
    
    // Always save if there are active satellites or custom TLEs
    const shouldSave = allActiveIds.length > 0 || customTles.length > 0;
    
    if (shouldSave) {
      try {
        setUserTlePreferences(() => ({
          customTles,
          activeCustomIds: allActiveIds, // Save ALL active IDs
          lastVersion: newState.version
        }));
        console.log(`💾 Saved ${customTles.length} custom TLEs and ${allActiveIds.length} active satellites to localStorage`);
      } catch (error) {
        console.error('❌ Failed to save user preferences:', error);
      }
    }
  }, []); // Remove all dependencies to prevent stale closures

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
        tleState={tleState}
        hasLoadedFullDatabase={hasLoadedFullDatabase}
        onConfigChange={handleConfigChange}
        onFailureToggle={handleFailureToggle}
        onReset={handleReset}
        onRealTime={handleRealTime}
        onToggleSatelliteVisibility={handleToggleSatelliteVisibility}
        onTleStateChange={handleTleStateChange}
      />
    </BrowserRouter>
  );
}

export default App;
