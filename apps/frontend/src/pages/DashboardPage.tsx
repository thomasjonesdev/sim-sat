import React from 'react';
import type { 
  SatelliteData, 
  SimulationConfig, 
  OrbitalPath, 
  SunPosition 
} from '@sim-sat/shared';
import { Socket } from 'socket.io-client';
import { GlobeVisualization } from '../components/GlobeVisualization';
import { LiveTelemetryPanel } from '../components/LiveTelemetryPanel';
import { OrbitalDataPanel } from '../components/OrbitalDataPanel';

interface DashboardPageProps {
  socket: Socket | null;
  satellites: Map<string, SatelliteData>;
  orbitalPaths: OrbitalPath[];
  config: SimulationConfig;
  selectedSatellite: SatelliteData | null;
  sunPosition: SunPosition | null;
  failures: Set<string>;
  frequencyData: { actualFreq: number; dataPoints: number; simTime: string };
  isConnected: boolean;
  onConfigChange: (config: Partial<SimulationConfig>) => void;
  onFailureToggle: (type: string) => void;
  onReset: () => void;
  onRealTime: () => void;
  onToggleSatelliteVisibility: (name: string, visible: boolean) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  socket,
  satellites,
  orbitalPaths,
  config,
  selectedSatellite,
  sunPosition,
  failures,
  frequencyData,
  isConnected,
  onConfigChange,
  onFailureToggle,
  onReset,
  onRealTime,
  onToggleSatelliteVisibility
}) => {
  return (
    <div className="h-full grid grid-cols-[320px_1fr_320px] gap-0">
      {/* Left panel - Live Telemetry with Sparklines */}
      <div className="bg-main border-r border-border overflow-y-auto scrollbar-thin scrollbar-track-background scrollbar-thumb-border hover:scrollbar-thumb-border/80 h-[calc(100vh-50px)]">
        <LiveTelemetryPanel 
          satellite={selectedSatellite}
          failures={failures}
        />
      </div>

      {/* Center - Globe visualization */}
      <div className="relative bg-background overflow-hidden h-[calc(100vh-50px)]">
        <GlobeVisualization 
          satellites={Array.from(satellites.values())}
          orbitalPaths={orbitalPaths}
          config={config}
          selectedSatellite={selectedSatellite}
          sunPosition={sunPosition}
        />
      </div>

      {/* Right panel - Orbital Data and System Status */}
      <div className="bg-main border-l border-border overflow-y-auto scrollbar-thin scrollbar-track-background scrollbar-thumb-border hover:scrollbar-thumb-border/80 h-[calc(100vh-50px)]">
        <OrbitalDataPanel 
          satellite={selectedSatellite}
          socket={socket}
          frequencyData={frequencyData}
          failures={failures}
          onFailureToggle={onFailureToggle}
        />
      </div>
    </div>
  );
}; 