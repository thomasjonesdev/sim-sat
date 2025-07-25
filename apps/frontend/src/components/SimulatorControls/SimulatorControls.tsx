import React from 'react';
import type { SimulationConfig } from '@sim-sat/shared';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';

// Custom hooks
import { useSimulatorConfig } from './hooks/useSimulatorConfig';

// Components
import { SimulationControlsCard } from './components/SimulationControlsCard';
import { TimeScaleCard } from './components/TimeScaleCard';
import { UpdateRateCard } from './components/UpdateRateCard';
import { ViewControlsCard } from './components/ViewControlsCard';
import { OrbitalPathsCard } from './components/OrbitalPathsCard';
import { FailuresCard } from './components/FailuresCard';
import { CompactControls } from './components/CompactControls';

// Configuration
import { cardStyles } from './config/simulatorConfig';

interface SimulatorControlsProps {
  config: SimulationConfig;
  onConfigChange: (config: Partial<SimulationConfig>) => void;
  onFailureToggle?: (type: string) => void;
  onReset: () => void;
  onRealTime: () => void;
  failures?: Set<string>;
  compact?: boolean;
}

const SimulatorControlsComponent: React.FC<SimulatorControlsProps> = ({
  config,
  onConfigChange,
  onFailureToggle,
  onReset,
  onRealTime,
  failures = new Set(),
  compact = false
}) => {
  const {
    timeScale,
    updateRate,
    isFollowing,
    showPaths,
    orbitalPathOrbits,
    orbitalPathResolution,
    updateTimeScale,
    updateUpdateRate,
    toggleFollow,
    togglePaths,
    updateOrbitalPathOrbits,
    updateOrbitalPathResolution,
    resetView,
    toggleSimulation
  } = useSimulatorConfig(config, { onChange: onConfigChange });

  const handleToggleSimulation = () => {
    toggleSimulation(!config.isRunning);
  };

  if (compact) {
    return (
      <CompactControls
        isRunning={config.isRunning}
        timeScale={timeScale}
        updateRate={updateRate}
        isFollowing={isFollowing}
        showPaths={showPaths}
        orbitalPathOrbits={orbitalPathOrbits}
        onToggleSimulation={handleToggleSimulation}
        onTimeScaleChange={updateTimeScale}
        onUpdateRateChange={updateUpdateRate}
        onToggleFollow={toggleFollow}
        onTogglePaths={togglePaths}
        onOrbitalPathOrbitsChange={updateOrbitalPathOrbits}
        onResetView={resetView}
        onReset={onReset}
        onRealTime={onRealTime}
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Header Card */}
      <Card className={cardStyles.card}>
        <CardHeader className="pb-3">
          <CardTitle className={cardStyles.primaryTitle}>
            <span className={cardStyles.titleIndicator}></span>
            SIMULATOR CONTROLS
          </CardTitle>
        </CardHeader>
      </Card>
      
      {/* Control Sections */}
      <SimulationControlsCard
        isRunning={config.isRunning}
        onToggleSimulation={handleToggleSimulation}
        onReset={onReset}
        onRealTime={onRealTime}
      />
      
      <TimeScaleCard
        value={timeScale}
        onChange={updateTimeScale}
      />
      
      <UpdateRateCard
        value={updateRate}
        onChange={updateUpdateRate}
      />
      
      <ViewControlsCard
        isFollowing={isFollowing}
        showPaths={showPaths}
        onToggleFollow={toggleFollow}
        onTogglePaths={togglePaths}
        onResetView={resetView}
      />
      
      <OrbitalPathsCard
        orbits={orbitalPathOrbits}
        resolution={orbitalPathResolution}
        onOrbitsChange={updateOrbitalPathOrbits}
        onResolutionChange={updateOrbitalPathResolution}
      />
      
      <FailuresCard
        failures={failures}
        onFailureToggle={onFailureToggle}
      />
    </div>
  );
};

// Memoize component to prevent unnecessary re-renders
export const SimulatorControls = React.memo(SimulatorControlsComponent); 