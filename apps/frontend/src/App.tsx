import { useState, useEffect, useCallback } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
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
import { LandingPage } from './app/landing';
import { DEFAULT_CONFIG, SOCKET_EVENTS } from '@sim-sat/shared';
import { AppLayout } from './components/layout/AppLayout';
import { loadSatelliteDatabase, convertToTLEItems } from '@sim-sat/shared';
import { PreferencesProvider, usePreferences } from './contexts/PreferencesContext';
import { NotFoundPage } from './app/not-found';

// Empty initial state - will be populated from database
const EMPTY_TLE_STATE: TLEManagementState = {
  items: [],
  activeItems: [],
  lastSync: Date.now(),
  version: 1
};

function AppContent() {
  const { preferences, updatePreference } = usePreferences();
  const [socket, setSocket] = useState<Socket<ServerToClientEvents, ClientToServerEvents> | null>(null);
  const [satellites, setSatellites] = useState<Map<string, SatelliteData>>(new Map());
  const [orbitalPaths, setOrbitalPaths] = useState<OrbitalPath[]>([]);
  
  // Initialize config with user preferences
  const [config, setConfig] = useState<SimulationConfig>(() => ({
    ...DEFAULT_CONFIG,
    selectedSatellite: preferences.selectedSatellite,
    isFollowing: preferences.isFollowing,
    timeScale: preferences.timeScale,
    updateRate: preferences.updateRate,
    showPaths: preferences.showPaths,
    orbitalPathOrbits: preferences.orbitalPathOrbits,
    orbitalPathResolution: preferences.orbitalPathResolution,
  }));
  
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

  // Sync config with preferences when preferences change (avoiding infinite loops)
  useEffect(() => {
    setConfig(prev => ({
      ...prev,
      selectedSatellite: preferences.selectedSatellite,
      isFollowing: preferences.isFollowing,
      timeScale: preferences.timeScale,
      updateRate: preferences.updateRate,
      showPaths: preferences.showPaths,
      orbitalPathOrbits: preferences.orbitalPathOrbits,
      orbitalPathResolution: preferences.orbitalPathResolution,
    }));
  }, [
    preferences.selectedSatellite,
    preferences.isFollowing,
    preferences.timeScale,
    preferences.updateRate,
    preferences.showPaths,
    preferences.orbitalPathOrbits,
    preferences.orbitalPathResolution,
  ]);

  // Load satellite database on startup  
  useEffect(() => {
    let isMounted = true;
    let isLoading = false; // Prevent multiple loads
    
    const initializeApp = async () => {
      if (isLoading || !isMounted) {
        console.log('🔄 Database already loading or component unmounted, skipping...');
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
      } finally {
        isLoading = false;
      }
    };

    initializeApp();
    
    return () => {
      isMounted = false;
    };
  }, []); // Empty dependency - only run once on startup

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
        // Update config from backend, but preserve user preferences for UI state
        setConfig(prevConfig => ({
          ...prevConfig,
          ...state.config,
          // Keep user preferences for these UI-specific settings
          selectedSatellite: preferences.selectedSatellite || state.config.selectedSatellite,
          isFollowing: preferences.isFollowing,
          showPaths: preferences.showPaths,
          orbitalPathOrbits: preferences.orbitalPathOrbits,
          orbitalPathResolution: preferences.orbitalPathResolution,
        }));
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

    // Update preferences first for persistence
    if (newConfig.selectedSatellite !== undefined) {
      updatePreference('selectedSatellite', newConfig.selectedSatellite);
      if (newConfig.selectedSatellite) {
        socket.emit('selectSatellite', newConfig.selectedSatellite);
      }
    }
    if (newConfig.isFollowing !== undefined) {
      console.log('🎯 User toggled following mode:', newConfig.isFollowing);
      updatePreference('isFollowing', newConfig.isFollowing);
      socket.emit('followSatellite', newConfig.isFollowing);
    }
    if (newConfig.showPaths !== undefined) {
      updatePreference('showPaths', newConfig.showPaths);
      socket.emit('toggleOrbitalPath', newConfig.showPaths);
    }
    if (newConfig.orbitalPathOrbits !== undefined) {
      console.log('🛰️ User changed orbital path orbits:', newConfig.orbitalPathOrbits);
      updatePreference('orbitalPathOrbits', newConfig.orbitalPathOrbits);
      socket.emit('setOrbitalPathOrbits', newConfig.orbitalPathOrbits);
    }
    if (newConfig.orbitalPathResolution !== undefined) {
      console.log('🛰️ User changed orbital path resolution:', newConfig.orbitalPathResolution);
      updatePreference('orbitalPathResolution', newConfig.orbitalPathResolution);
      socket.emit('setOrbitalPathResolution', newConfig.orbitalPathResolution);
    }
    if (newConfig.timeScale !== undefined) {
      updatePreference('timeScale', newConfig.timeScale);
      socket.emit('setTimeScale', newConfig.timeScale);
    }
    if (newConfig.updateRate !== undefined) {
      updatePreference('updateRate', newConfig.updateRate);
      socket.emit('setUpdateRate', newConfig.updateRate);
    }
    if (newConfig.isRunning !== undefined && newConfig.isRunning !== config.isRunning) {
      socket.emit('toggleSimulation');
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
      // Reset following state preference on simulation reset
      updatePreference('isFollowing', false);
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
      <LandingPage 
        isConnected={isConnected}
        satellites={satellites}
        orbitalPaths={orbitalPaths}
      />
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="*" element={<NotFoundPage 
          isConnected={isConnected}
          satellites={satellites}
          orbitalPaths={orbitalPaths}
        />} />
        <Route path="/" element={<AppLayout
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
      />} />
      </Routes>
      
    </BrowserRouter>
  );
}

// Wrapper component that provides preferences context
function App() {
  return (
    <PreferencesProvider>
      <AppContent />
    </PreferencesProvider>
  );
}

export default App;
