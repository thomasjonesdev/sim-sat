import React from 'react';
import { Routes, Route } from 'react-router-dom';
import type { 
  SatelliteData, 
  SimulationConfig, 
  OrbitalPath, 
  SunPosition,
  TLEManagementState
} from '@sim-sat/shared';
import { Socket } from 'socket.io-client';
import { Sidebar } from './Sidebar';
import { SimulatorControls } from './SimulatorControls';
import { SatelliteSelector } from './SatelliteSelector';
import { DashboardPage } from '../pages/DashboardPage';
import { TelemetryPage } from '../pages/TelemetryPage';
import { TLEManagementPage } from '../pages/TLEManagementPage';

interface AppLayoutProps {
  socket: Socket | null;
  satellites: Map<string, SatelliteData>;
  orbitalPaths: OrbitalPath[];
  config: SimulationConfig;
  selectedSatellite: SatelliteData | null;
  sunPosition: SunPosition | null;
  failures: Set<string>;
  frequencyData: { actualFreq: number; dataPoints: number; simTime: string };
  isConnected: boolean;
  tleState: TLEManagementState;
  onConfigChange: (config: Partial<SimulationConfig>) => void;
  onFailureToggle: (type: string) => void;
  onReset: () => void;
  onRealTime: () => void;
  onToggleSatelliteVisibility: (name: string, visible: boolean) => void;
  onTleStateChange: (state: TLEManagementState) => void;
}

export const AppLayout: React.FC<AppLayoutProps> = ({
  socket,
  satellites,
  orbitalPaths,
  config,
  selectedSatellite,
  sunPosition,
  failures,
  frequencyData,
  isConnected,
  tleState,
  onConfigChange,
  onFailureToggle,
  onReset,
  onRealTime,
  onToggleSatelliteVisibility,
  onTleStateChange
}) => {
  // Get active TLE items for satellite selector
  const activeTleItems = tleState.items.filter(item => item.isActive);
  return (
    <div className="w-full h-screen bg-background grid grid-rows-[60px_1fr]">
      {/* Top Menu Bar */}
      <div className="bg-main border-b border-border flex items-center justify-between px-2">
        {/* Left side - Connection status */}
        <div className="flex items-center space-x-4">
          <div className={`flex items-center space-x-2 px-3 py-1.5 rounded-md text-xs font-medium border ${
          isConnected 
            ? 'bg-sparkline/10 border-sparkline/30 text-sparkline' 
            : 'bg-alternate/10 border-alternate/30 text-alternate'
        }`}>
          {isConnected ? '● CONNECTED' : '● DISCONNECTED'}
        </div>
        <SimulatorControls 
            config={config}
            onConfigChange={onConfigChange}
            onFailureToggle={onFailureToggle}
            onReset={onReset}
            onRealTime={onRealTime}
            failures={failures}
            compact={true}
          />
        </div>
          
        {/* Right side - System info */}
        <div className="text-xs text-muted-foreground font-mono flex items-center space-x-4">
          <SatelliteSelector 
            tleItems={activeTleItems}
            satellites={satellites}
            selectedSatellite={config.selectedSatellite}
            onSelect={(name) => onConfigChange({ selectedSatellite: name })}
            onToggleVisibility={onToggleSatelliteVisibility}
            following={config.isFollowing}
          />
        </div>
      </div>

      {/* Main content area with sidebar */}
      <div className="flex h-full">
        {/* Sidebar */}
        <Sidebar />

        {/* Main content */}
        <div className="flex-1">
          <Routes>
            <Route 
              path="/" 
              element={
                <DashboardPage
                  socket={socket}
                  satellites={satellites}
                  orbitalPaths={orbitalPaths}
                  config={config}
                  selectedSatellite={selectedSatellite}
                  sunPosition={sunPosition}
                  failures={failures}
                  frequencyData={frequencyData}
                  isConnected={isConnected}
                  onConfigChange={onConfigChange}
                  onFailureToggle={onFailureToggle}
                  onReset={onReset}
                  onRealTime={onRealTime}
                  onToggleSatelliteVisibility={onToggleSatelliteVisibility}
                />
              } 
            />
            <Route 
              path="/telemetry" 
              element={
                <TelemetryPage
                  satellite={selectedSatellite}
                />
              } 
            />
            <Route 
              path="/tle-management" 
              element={
                <TLEManagementPage
                  socket={socket}
                  isConnected={isConnected}
                  tleState={tleState}
                  onTleStateChange={onTleStateChange}
                />
              } 
            />
            <Route 
              path="/satellites" 
              element={
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <h2 className="text-2xl font-bold text-foreground mb-4">Satellites</h2>
                    <p className="text-muted-foreground">Satellite management coming soon...</p>
                  </div>
                </div>
              } 
            />
            <Route 
              path="/monitor" 
              element={
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <h2 className="text-2xl font-bold text-foreground mb-4">Monitor</h2>
                    <p className="text-muted-foreground">System monitoring coming soon...</p>
                  </div>
                </div>
              } 
            />
            <Route 
              path="/settings" 
              element={
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <h2 className="text-2xl font-bold text-foreground mb-4">Settings</h2>
                    <p className="text-muted-foreground">Settings panel coming soon...</p>
                  </div>
                </div>
              } 
            />
          </Routes>
        </div>
      </div>
    </div>
  );
}; 