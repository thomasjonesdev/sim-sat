import React from 'react';
import type { SatelliteData } from '@sim-sat/shared';
import { EARTH_RADIUS_KM } from '@sim-sat/shared';

interface SatelliteListProps {
  satellites: Map<string, SatelliteData>;
  selectedSatellite: string | null;
  onSelect: (name: string) => void;
}

export const SatelliteList: React.FC<SatelliteListProps> = ({
  satellites,
  selectedSatellite,
  onSelect
}) => {
  const satelliteArray = Array.from(satellites.values()).filter(sat => sat && sat.name);

  const getStatusClass = (satellite: SatelliteData) => {
    if (!satellite.active) return 'status-inactive';
    
    // Check for critical conditions with null safety
    const battery = satellite.telemetry?.power?.battery ?? 100;
    const signal = satellite.telemetry?.communications?.signal ?? 100;
    
    if (battery < 20 || signal < 50) return 'status-critical';
    return 'status-active';
  };

  return (
    <div className="satellite-list">
      <div className="panel-header">
        SATELLITE FLEET
        {selectedSatellite && (
          <div style={{ 
            fontSize: '10px', 
            color: '#ff6b6b', 
            marginTop: '4px',
            fontWeight: 'normal'
          }}>
            SELECTED: {selectedSatellite}
          </div>
        )}
      </div>
      <div className="satellite-fleet">
        {satelliteArray.map((satellite) => (
          <div 
            key={satellite.name}
            className={`satellite-item ${satellite.name === selectedSatellite ? 'selected' : ''}`}
            onClick={() => onSelect(satellite.name)}
          >
            <span className="satellite-info">
              <span className={`status-dot ${getStatusClass(satellite)}`}></span>
              {satellite.name}
            </span>
            <span className="satellite-altitude">
              {((satellite.position?.alt ?? 0) * EARTH_RADIUS_KM).toFixed(0)}km
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}; 