import React from 'react';
import type { SatelliteData } from '@sim-sat/shared';
import { Socket } from 'socket.io-client';

// Custom hooks
import { useOrbitalData } from './hooks/useOrbitalData';

// Components
import { OrbitalParametersCard } from './components/OrbitalParametersCard';
import { AnomalyAnglesCard } from './components/AnomalyAnglesCard';
import { CurrentPositionCard } from './components/CurrentPositionCard';
import { SystemFailuresCard } from './components/SystemFailuresCard';

// Configuration
import { defaultOrbitalOptions } from './config/orbitalConfig';

interface OrbitalDataPanelProps {
  satellite: SatelliteData | null;
  socket: Socket | null;
  frequencyData: { actualFreq: number; dataPoints: number; simTime: string };
  failures: Set<string>;
  onFailureToggle: (type: string) => void;
}

const OrbitalDataPanelComponent: React.FC<OrbitalDataPanelProps> = ({ 
  satellite, 
  failures,
  onFailureToggle 
}) => {
  const orbitalData = useOrbitalData(satellite, {
    altitudeUnit: defaultOrbitalOptions.altitudeUnit,
    velocityUnit: defaultOrbitalOptions.velocityUnit,
    precision: defaultOrbitalOptions.precision
  });

  return (
    <div className="space-y-2">
      {/* Orbital Parameters */}
      <OrbitalParametersCard data={orbitalData.orbitalParameters} />

      {/* Current Anomaly Angles */}
      <AnomalyAnglesCard data={orbitalData.anomalyAngles} />

      {/* Current Position */}
      <CurrentPositionCard data={orbitalData.currentPosition} />

      {/* System Failures */}
      <SystemFailuresCard
        failures={failures}
        onFailureToggle={onFailureToggle}
      />
    </div>
  );
};

// Memoize component to prevent unnecessary re-renders
export const OrbitalDataPanel = React.memo(OrbitalDataPanelComponent); 