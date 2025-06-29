import React from 'react';
import type { SatelliteData } from '@sim-sat/shared';
import { EARTH_RADIUS_KM } from '@sim-sat/shared';

interface TelemetryPanelProps {
  satellite: SatelliteData | null;
}

export const TelemetryPanel: React.FC<TelemetryPanelProps> = ({ satellite }) => {
  if (!satellite) {
    return (
      <div className="telemetry-panel">
        <div className="panel-header">🛰️ LIVE TELEMETRY</div>
        <div className="no-data">No satellite selected</div>
      </div>
    );
  }

  // Safe number formatting with fallbacks
  const safeFixed = (value: number | undefined | null, digits: number = 2): string => {
    return (value ?? 0).toFixed(digits);
  };

  const getStatusClass = (value: number, good: number, warning: number) => {
    if (value >= good) return 'data-good';
    if (value >= warning) return 'data-warning';
    return 'data-critical';
  };

  const getBatteryClass = (battery: number) => getStatusClass(battery, 50, 20);
  const getSignalClass = (signal: number) => getStatusClass(signal, 80, 50);

  return (
    <div className="telemetry-panel">
      <div className="panel-header">🛰️ LIVE TELEMETRY</div>
      
      <div className="telemetry-section">
        <div className="section-title">Orbital Parameters</div>
        <div className="data-row">
          <span className="data-label">Latitude:</span>
          <span className="data-value">{safeFixed(satellite.position?.lat, 4)}°</span>
        </div>
        <div className="data-row">
          <span className="data-label">Longitude:</span>
          <span className="data-value">{safeFixed(satellite.position?.lng, 4)}°</span>
        </div>
        <div className="data-row">
          <span className="data-label">Altitude:</span>
          <span className="data-value">{safeFixed((satellite.position?.alt ?? 0) * EARTH_RADIUS_KM, 1)} km</span>
        </div>
        <div className="data-row">
          <span className="data-label">Velocity:</span>
          <span className="data-value">{safeFixed((satellite.velocity?.magnitude ?? 0) * 3.6, 2)} km/h</span>
        </div>
        <div className="data-row">
          <span className="data-label">Period:</span>
          <span className="data-value">{safeFixed(90 + Math.random() * 10, 1)} min</span>
        </div>
      </div>

      <div className="telemetry-section">
        <div className="section-title">Attitude Control</div>
        <div className="data-row">
          <span className="data-label">Roll:</span>
          <span className="data-value">{safeFixed(satellite.telemetry?.attitude?.roll)}°</span>
        </div>
        <div className="data-row">
          <span className="data-label">Pitch:</span>
          <span className="data-value">{safeFixed(satellite.telemetry?.attitude?.pitch)}°</span>
        </div>
        <div className="data-row">
          <span className="data-label">Yaw:</span>
          <span className="data-value">{safeFixed(satellite.telemetry?.attitude?.yaw)}°</span>
        </div>
        <div className="data-row">
          <span className="data-label">Angular Rate:</span>
          <span className="data-value">{safeFixed(satellite.telemetry?.attitude?.rate, 3)}°/s</span>
        </div>
      </div>

      <div className="telemetry-section">
        <div className="section-title">Power Systems</div>
        <div className="data-row">
          <span className="data-label">Battery Level:</span>
          <span className={`data-value ${getBatteryClass(satellite.telemetry?.power?.battery ?? 0)}`}>
            {safeFixed(satellite.telemetry?.power?.battery, 1)}%
          </span>
        </div>
        <div className="data-row">
          <span className="data-label">Solar Array:</span>
          <span className="data-value">{safeFixed(satellite.telemetry?.power?.solar, 1)}W</span>
        </div>
        <div className="data-row">
          <span className="data-label">Bus Voltage:</span>
          <span className="data-value">{safeFixed(satellite.telemetry?.power?.voltage, 1)}V</span>
        </div>
        <div className="data-row">
          <span className="data-label">Power Draw:</span>
          <span className="data-value">{safeFixed(satellite.telemetry?.power?.draw, 0)}W</span>
        </div>
      </div>

      <div className="telemetry-section">
        <div className="section-title">Thermal</div>
        <div className="data-row">
          <span className="data-label">Core Temp:</span>
          <span className="data-value">{safeFixed(satellite.telemetry?.thermal?.core, 1)}°C</span>
        </div>
        <div className="data-row">
          <span className="data-label">Solar Panels:</span>
          <span className="data-value">{safeFixed(satellite.telemetry?.thermal?.solar, 1)}°C</span>
        </div>
        <div className="data-row">
          <span className="data-label">Battery:</span>
          <span className="data-value">{safeFixed(satellite.telemetry?.thermal?.battery, 1)}°C</span>
        </div>
      </div>

      <div className="telemetry-section">
        <div className="section-title">Communications</div>
        <div className="data-row">
          <span className="data-label">Signal Strength:</span>
          <span className={`data-value ${getSignalClass(satellite.telemetry?.communications?.signal ?? 0)}`}>
            {safeFixed(satellite.telemetry?.communications?.signal, 1)}%
          </span>
        </div>
        <div className="data-row">
          <span className="data-label">Data Rate:</span>
          <span className="data-value">{safeFixed(satellite.telemetry?.communications?.dataRate, 0)} bps</span>
        </div>
        <div className="data-row">
          <span className="data-label">Packet Loss:</span>
          <span className="data-value">{safeFixed(satellite.telemetry?.communications?.packetLoss, 2)}%</span>
        </div>
      </div>
    </div>
  );
}; 