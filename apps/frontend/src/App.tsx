import { useState, useEffect } from 'react';
import { io, Socket } from 'socket.io-client';
import type { 
  SatelliteData, 
  SimulationConfig, 
  ServerToClientEvents, 
  ClientToServerEvents,
  OrbitalPath 
} from '@sim-sat/shared';
import { DEFAULT_CONFIG, SOCKET_EVENTS } from '@sim-sat/shared';
import { GlobeVisualization } from './components/GlobeVisualization';
import { TelemetryPanel } from './components/TelemetryPanel';
import { SimulatorControls } from './components/SimulatorControls';
import { SatelliteList } from './components/SatelliteList';
import { FrequencyDisplay } from './components/FrequencyDisplay';
import './App.css';

function App() {
  const [socket, setSocket] = useState<Socket<ServerToClientEvents, ClientToServerEvents> | null>(null);
  const [satellites, setSatellites] = useState<Map<string, SatelliteData>>(new Map());
  const [orbitalPaths, setOrbitalPaths] = useState<OrbitalPath[]>([]);
  const [config, setConfig] = useState<SimulationConfig>(DEFAULT_CONFIG);
  const [failures, setFailures] = useState<Set<string>>(new Set());
  const [frequencyData, setFrequencyData] = useState({ actualFreq: 0, dataPoints: 0, simTime: '--' });
  const [isConnected, setIsConnected] = useState(false);
  const [initialDataLoaded, setInitialDataLoaded] = useState(false);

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
      console.log('📡 Received telemetry update:', data.satellites.length, 'satellites');
      const satelliteMap = new Map<string, SatelliteData>();
      data.satellites.forEach((sat: any) => {
        satelliteMap.set(sat.name, sat);
      });
      setSatellites(satelliteMap);
      
      // Mark initial data as loaded when we receive satellites
      if (!initialDataLoaded && data.satellites.length > 0) {
        console.log('✅ Initial satellite data loaded, enabling globe rendering');
        setInitialDataLoaded(true);
      }
    });

    newSocket.on(SOCKET_EVENTS.ORBITAL_PATHS_UPDATE, (data) => {
      console.log('🔄 Received dynamic orbital paths update:', data.orbitalPaths.length, 'satellites');
      data.orbitalPaths.forEach((path: OrbitalPath) => {
        console.log(`  - ${path.name}: ${path.coords.length} points (dynamic segment)`);
      });
      setOrbitalPaths(data.orbitalPaths);
      console.log('🎯 Dynamic orbital paths updated, rendering centered on satellites');
    });

    newSocket.on(SOCKET_EVENTS.SIMULATION_STATE, (state) => {
      if (state.config) {
        setConfig(state.config);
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
  }, []);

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
      socket.emit('followSatellite', newConfig.isFollowing);
    }
    if (newConfig.showPaths !== undefined) {
      console.log('🔄 Toggling orbital paths:', newConfig.showPaths);
      socket.emit('toggleOrbitalPath', newConfig.showPaths);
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
    }
  };

  const handleRealTime = () => {
    if (socket) {
      socket.emit('toggleRealTime');
    }
  };

  const selectedSatellite = config.selectedSatellite ? satellites.get(config.selectedSatellite) || null : null;

  if (!isConnected || !initialDataLoaded) {
    return (
      <div className="app">
        <div className="loading-screen" style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'linear-gradient(135deg, #0c0c0c 0%, #1a1a2e 50%, #16213e 100%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#ffffff',
          fontSize: '18px',
          zIndex: 9999
        }}>
          <div style={{ marginBottom: '20px', fontSize: '48px' }}>🛰️</div>
          <div style={{ marginBottom: '10px' }}>
            {!isConnected ? 'Connecting to satellite network...' : 'Loading orbital data...'}
          </div>
          <div style={{ 
            width: '300px', 
            height: '4px', 
            background: 'rgba(255,255,255,0.2)', 
            borderRadius: '2px',
            overflow: 'hidden',
            marginTop: '20px'
          }}>
            <div style={{
              width: isConnected ? '75%' : '25%',
              height: '100%',
              background: 'linear-gradient(90deg, #2ed573, #0097e6)',
              borderRadius: '2px',
              transition: 'width 0.5s ease'
            }} />
          </div>
          <div style={{ marginTop: '15px', fontSize: '14px', opacity: 0.7 }}>
            {satellites.size} satellites • {orbitalPaths.length} orbital paths
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <div className={`connection-status ${isConnected ? 'connected' : 'disconnected'}`}>
        {isConnected ? '🟢 Connected' : '🔴 Disconnected'}
      </div>

      <GlobeVisualization 
        satellites={Array.from(satellites.values())}
        orbitalPaths={orbitalPaths}
        config={config}
        selectedSatellite={selectedSatellite}
      />

      <TelemetryPanel 
        satellite={selectedSatellite}
      />

      <SimulatorControls 
        config={config}
        onConfigChange={handleConfigChange}
        onFailureToggle={handleFailureToggle}
        onReset={handleReset}
        onRealTime={handleRealTime}
        failures={failures}
      />

      <SatelliteList 
        satellites={satellites}
        selectedSatellite={config.selectedSatellite}
        onSelect={(name) => handleConfigChange({ selectedSatellite: name })}
      />

      <FrequencyDisplay 
        frequencyData={frequencyData}
      />
    </div>
  );
}

export default App;
