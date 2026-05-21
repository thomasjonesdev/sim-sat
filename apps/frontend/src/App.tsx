import { useState, useEffect, useCallback } from 'react';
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
import { LandingPage } from './app/landing';
import { DEFAULT_CONFIG, SOCKET_EVENTS } from '@sim-sat/shared';
import { AppLayout } from './app/MainLayout';
import { loadSatelliteDatabase, convertToTLEItems } from '@sim-sat/shared';
import { PreferencesProvider, usePreferences } from './contexts/PreferencesContext';


// Empty initial state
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
  
  // Initialize config with user preferences ONCE on mount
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
  // Start empty, will be populated from database on startup
  const [tleState, setTleState] = useState<TLEManagementState>(EMPTY_TLE_STATE);
  const [hasLoadedFullDatabase, setHasLoadedFullDatabase] = useState(false);
  
  // Store only user preferences in localStorage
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
    let isMounted = true;
    let isLoading = false; // Prevent multiple loads
    
    const initializeApp = async () => {
      if (isLoading || !isMounted) {
        console.log(' Database already loading or component unmounted, skipping...');
        return;
      }
      
      isLoading = true;
      
      // try {
      //   localStorage.removeItem('sim-sat-tle-management');
      //   console.log('🧹 Cleaned up old localStorage key to prevent quota issues');
      // } catch (error) {
      //   console.log('ℹ️ Old localStorage key already clean');
      // }

      console.log(`User preferences available: ${userTlePreferences.customTles.length} custom TLEs, ${userTlePreferences.activeCustomIds.length} active satellites`);

      // Load satellite database immediately on app startup
      try {
        console.log('Loading satellite database on app startup...');
        const database = await loadSatelliteDatabase();
        const satellites = convertToTLEItems(database.satellites);
        
        // Find default satellite by name and get their IDs for consistent state management
        const defaultSatelliteNames = ['ISS (ZARYA)'];
        const defaultSatelliteIds = new Set<string>();
        
        // Build a map of available satellites for easy lookup
        const satellitesByName = new Map(satellites.map(sat => [sat.name, sat]));
        
        // Convert default names to IDs
        for (const name of defaultSatelliteNames) {
          const satellite = satellitesByName.get(name);
          if (satellite) {
            defaultSatelliteIds.add(satellite.id);
            console.log(`Found default satellite: ${name} -> ID: ${satellite.id}`);
          } else {
            console.warn(`Default satellite not found in database: ${name}`);
          }
        }
        
        // Use saved active satellites if available, otherwise use defaults
        const savedActiveSatellites = new Set(userTlePreferences.activeCustomIds);
        console.log(`Saved active satellites (${savedActiveSatellites.size} IDs):`, Array.from(savedActiveSatellites));
        console.log(`Default active satellites (${defaultSatelliteIds.size} IDs):`, Array.from(defaultSatelliteIds));
        
        // Determine which satellites should be active - use IDs consistently
        const activeSatelliteIds = savedActiveSatellites.size > 0 ? savedActiveSatellites : defaultSatelliteIds;
        
        const enhancedItems = satellites.map(sat => {
          const isActive = activeSatelliteIds.has(sat.id);
          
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
        console.log(' Satellite database loaded successfully on app startup');
        
      } catch (error) {
        console.error(' Failed to load satellite database on startup:', error);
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
      // console.log(' Received telemetry update:', data.satellites.length, 'satellites');
      const satelliteMap = new Map<string, SatelliteData>();
      if (data.satellites && Array.isArray(data.satellites)) {
        data.satellites.forEach((sat: SatelliteData) => {
          satelliteMap.set(sat.name, sat);
        });
      }
      setSatellites(satelliteMap);
      
      // Update sun position for day/night cycle
      if (data.sunPosition) {
        setSunPosition(data.sunPosition);
        // console.log('☀️ Sun position updated:', data.sunPosition);
      }
      
      // Mark initial data as loaded when we receive satellites (if not already loaded from database)
      setInitialDataLoaded(prev => {
        if (!prev && data.satellites && data.satellites.length > 0) {
          console.log(' Initial satellite telemetry data loaded from backend');
          return true;
        }
        return prev;
      });
    });

    newSocket.on(SOCKET_EVENTS.ORBITAL_PATHS_UPDATE, (data) => {
      // console.log(' Received dynamic orbital paths update:', data.orbitalPaths.length, 'satellites');
      // data.orbitalPaths.forEach((path: OrbitalPath) => {
      //   console.log(`  - ${path.name}: ${path.coords.length} points (dynamic segment)`);
      // });
      setOrbitalPaths(data.orbitalPaths);
      // console.log('🎯 Dynamic orbital paths updated, rendering centered on satellites');
    });

    newSocket.on(SOCKET_EVENTS.SIMULATION_STATE, (state) => {
      // console.log(' Received simulation state update:', state);
      if (state.config) {
        // Update config from backend, preserving current config state to avoid overriding user selections
        setConfig(prevConfig => ({
          ...prevConfig,
          ...state.config,
          // Preserve current UI state instead of overriding with potentially stale preferences
          selectedSatellite: prevConfig.selectedSatellite || state.config.selectedSatellite,
          isFollowing: prevConfig.isFollowing,
          showPaths: prevConfig.showPaths,
          orbitalPathOrbits: prevConfig.orbitalPathOrbits,
          orbitalPathResolution: prevConfig.orbitalPathResolution,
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
  // IMPORTANT: Only sync after the satellite database has loaded — otherwise the
  // initial empty tleState fires a sync with 0 items that wipes the backend's fleet.
  useEffect(() => {
    if (!socket || !isConnected || !hasLoadedFullDatabase) return;
    
    const syncTimeout = setTimeout(() => {
      console.log(` Syncing ${tleState.activeItems.length} active TLEs with backend`);
      socket.emit('syncActiveTLEs', tleState.activeItems);
    }, 500); // 500ms debounce
    
    return () => clearTimeout(syncTimeout);
  }, [socket, isConnected, tleState.activeItems, hasLoadedFullDatabase]);

  const handleConfigChange = (newConfig: Partial<SimulationConfig>) => {
    if (!socket) return;

    // Update config state immediately to prevent race conditions
    setConfig(prev => ({ ...prev, ...newConfig }));

    // Update preferences for persistence (but don't let preference changes override config)
    if (newConfig.selectedSatellite !== undefined) {
      updatePreference('selectedSatellite', newConfig.selectedSatellite);
      if (newConfig.selectedSatellite) {
        socket.emit('selectSatellite', newConfig.selectedSatellite);
      }
    }
    if (newConfig.isFollowing !== undefined) {
      updatePreference('isFollowing', newConfig.isFollowing);
      socket.emit('followSatellite', newConfig.isFollowing);
    }
    if (newConfig.showPaths !== undefined) {
      updatePreference('showPaths', newConfig.showPaths);
      socket.emit('toggleOrbitalPath', newConfig.showPaths);
    }
    if (newConfig.orbitalPathOrbits !== undefined) {
      console.log('User changed orbital path orbits:', newConfig.orbitalPathOrbits);
      updatePreference('orbitalPathOrbits', newConfig.orbitalPathOrbits);
      socket.emit('setOrbitalPathOrbits', newConfig.orbitalPathOrbits);
    }
    if (newConfig.orbitalPathResolution !== undefined) {
      console.log('User changed orbital path resolution:', newConfig.orbitalPathResolution);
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
    
    setTleState(prevState => {
      console.log(`🔍 Previous state: ${prevState.items.length} satellites, ${prevState.activeItems.length} active`);
      return newState;
    });
    
    // Mark that we've loaded the full database if this is a full load
    if (isFullDatabaseLoad && newState.items.length > 1000) {
      setHasLoadedFullDatabase(true);
      console.log(`📊 Marked full database as loaded (${newState.items.length} satellites)`);
    }
    
    // Save user preferences: custom TLEs and ALL active satellite IDs
    const customTles = newState.items.filter(item => item.source === 'manual');
    
    // Save ALL active satellite IDs, not just custom ones
    const allActiveIds = newState.activeItems;
    
    // Validate that the currently selected satellite is still active
    // If not, clear the selection to prevent getting stuck
    const activeSatelliteNames = new Set(
      newState.items
        .filter(item => item.isActive)
        .map(item => item.name)
    );
    
    if (config.selectedSatellite && !activeSatelliteNames.has(config.selectedSatellite)) {
      console.log(`🔄 Selected satellite "${config.selectedSatellite}" is no longer active, clearing selection`);
      setConfig(prev => ({ ...prev, selectedSatellite: null }));
      updatePreference('selectedSatellite', null);
    }
    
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
        console.error('⚠️ Failed to save user preferences:', error);
      }
    }
  }, [config.selectedSatellite, updatePreference, setUserTlePreferences]); // Add necessary dependencies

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

// Wrapper component that provides preferences context
function App() {
  return (
    <PreferencesProvider>
      <AppContent />
    </PreferencesProvider>
  );
}

export default App;
