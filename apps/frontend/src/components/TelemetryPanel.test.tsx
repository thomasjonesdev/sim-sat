import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TelemetryPanel } from './TelemetryPanel';
import type { SatelliteData, SatelliteTelemetry, OrbitalParameters } from '@sim-sat/shared';

const mockTelemetry: SatelliteTelemetry = {
  attitude: {
    roll: 10.5,
    pitch: -5.2,
    yaw: 45.7,
    rate: 0.5
  },
  power: {
    battery: 85.0,
    solar: 450.0,
    voltage: 28.5,
    draw: 320.0
  },
  thermal: {
    core: 22.5,
    solar: 45.0,
    battery: 18.0
  },
  communications: {
    signal: 92.0,
    dataRate: 1024000,
    packetLoss: 0.2
  }
};

const mockOrbitalParameters: OrbitalParameters = {
  tle: "TEST SATELLITE\n1 12345U 98001A   23180.12345678  .00001234  00000-0  12345-4 0  9999\n2 12345  51.6350 123.4567 0001234  45.6789 314.1234 15.50000000123456",
  epoch: 1692545678000,
  inclination: 51.6350,
  rightAscension: 123.4567,
  eccentricity: 0.0001234,
  argumentOfPerigee: 45.6789,
  meanAnomaly: 314.1234,
  meanMotion: 15.50000000,
  semiMajorAxis: 6800.0,
  period: 92.8,
  apogee: 450.0,
  perigee: 420.0,
  trueAnomaly: 318.5,
  eccentricAnomaly: 315.2,
  meanAnomalyCurrent: 320.1
};

const mockSatellite: SatelliteData = {
  name: 'TEST SATELLITE',
  satrec: {},
  color: '#ff4757',
  position: {
    lat: 45.1234,
    lng: -123.5678,
    alt: 0.0672 // in globe radius units
  },
  velocity: {
    x: 3.2,
    y: -1.5,
    z: 6.8,
    magnitude: 7.68
  },
  telemetry: mockTelemetry,
  orbitalParameters: mockOrbitalParameters,
  active: true,
  visible: true
};

describe('TelemetryPanel', () => {
  describe('No Satellite Selected', () => {
    it('should render placeholder when no satellite is provided', () => {
      render(<TelemetryPanel satellite={null} />);
      
      expect(screen.getByText('🛰️ LIVE TELEMETRY')).toBeInTheDocument();
      expect(screen.getByText('No satellite selected')).toBeInTheDocument();
    });

    it('should show animated indicator when no satellite is selected', () => {
      render(<TelemetryPanel satellite={null} />);
      
      const indicator = screen.getByText('🛰️ LIVE TELEMETRY').previousElementSibling;
      expect(indicator).toHaveClass('animate-pulse');
    });
  });

  describe('Current Position', () => {
    it('should display satellite position data', () => {
      render(<TelemetryPanel satellite={mockSatellite} />);
      
      expect(screen.getByText('Current Position')).toBeInTheDocument();
      expect(screen.getByText('45.1234°')).toBeInTheDocument();
      expect(screen.getByText('-123.5678°')).toBeInTheDocument();
      expect(screen.getByText('428.2 km')).toBeInTheDocument(); // 0.0672 * 6371 = 428.2
    });

    it('should display velocity data', () => {
      render(<TelemetryPanel satellite={mockSatellite} />);
      
      expect(screen.getByText('Velocity')).toBeInTheDocument();
      expect(screen.getByText('27.65 km/h')).toBeInTheDocument(); // 7.68 * 3.6 = 27.65
    });

    it('should handle missing position data gracefully', () => {
      const satelliteWithoutPosition = {
        ...mockSatellite,
        position: { lat: undefined, lng: undefined, alt: undefined } as any
      };
      
      render(<TelemetryPanel satellite={satelliteWithoutPosition} />);
      
      expect(screen.getByText('0.0000°')).toBeInTheDocument();
      expect(screen.getByText('0.0 km')).toBeInTheDocument();
    });
  });

  describe('TLE Data', () => {
    it('should display TLE information', () => {
      render(<TelemetryPanel satellite={mockSatellite} />);
      
      expect(screen.getByText('TLE Data')).toBeInTheDocument();
      expect(screen.getByText('2023-08-20')).toBeInTheDocument(); // formatted epoch
      expect(screen.getByText('1 12345U 98001A   23180.12345678  .00001234  00000-0  12345-4 0  9999')).toBeInTheDocument();
      expect(screen.getByText('2 12345  51.6350 123.4567 0001234  45.6789 314.1234 15.50000000123456')).toBeInTheDocument();
    });

    it('should handle invalid TLE data gracefully', () => {
      const satelliteWithInvalidTLE = {
        ...mockSatellite,
        orbitalParameters: {
          ...mockOrbitalParameters,
          tle: "Invalid TLE"
        }
      };
      
      render(<TelemetryPanel satellite={satelliteWithInvalidTLE} />);
      
      expect(screen.getByText('TLE Data')).toBeInTheDocument();
      // Should not crash with invalid TLE format
    });
  });

  describe('Keplerian Elements', () => {
    it('should display orbital elements', () => {
      render(<TelemetryPanel satellite={mockSatellite} />);
      
      expect(screen.getByText('Keplerian Elements')).toBeInTheDocument();
      expect(screen.getByText('51.6350°')).toBeInTheDocument(); // inclination
      expect(screen.getByText('123.4567°')).toBeInTheDocument(); // RAAN
      expect(screen.getByText('0.000123')).toBeInTheDocument(); // eccentricity
      expect(screen.getByText('45.6789°')).toBeInTheDocument(); // argument of perigee
      expect(screen.getByText('314.1234°')).toBeInTheDocument(); // mean anomaly
      expect(screen.getByText('15.50000000 rev/day')).toBeInTheDocument(); // mean motion
    });

    it('should handle missing orbital elements gracefully', () => {
      const satelliteWithoutElements = {
        ...mockSatellite,
        orbitalParameters: {
          ...mockOrbitalParameters,
          inclination: undefined,
          rightAscension: undefined,
          eccentricity: undefined
        } as any
      };
      
      render(<TelemetryPanel satellite={satelliteWithoutElements} />);
      
      expect(screen.getByText('Keplerian Elements')).toBeInTheDocument();
      expect(screen.getByText('0.0000°')).toBeInTheDocument(); // fallback values
    });
  });

  describe('Orbital Characteristics', () => {
    it('should display orbital parameters', () => {
      render(<TelemetryPanel satellite={mockSatellite} />);
      
      expect(screen.getByText('Orbital Characteristics')).toBeInTheDocument();
      expect(screen.getByText('6800.0 km')).toBeInTheDocument(); // semi-major axis
      expect(screen.getByText('92.8 min')).toBeInTheDocument(); // period
      expect(screen.getByText('450.0 km')).toBeInTheDocument(); // apogee
      expect(screen.getByText('420.0 km')).toBeInTheDocument(); // perigee
    });
  });

  describe('Current Anomaly Angles', () => {
    it('should display anomaly angles', () => {
      render(<TelemetryPanel satellite={mockSatellite} />);
      
      expect(screen.getByText('Current Anomaly Angles')).toBeInTheDocument();
      expect(screen.getByText('318.5000°')).toBeInTheDocument(); // true anomaly
      expect(screen.getByText('315.2000°')).toBeInTheDocument(); // eccentric anomaly
      expect(screen.getByText('320.1000°')).toBeInTheDocument(); // mean anomaly current
    });
  });

  describe('System Telemetry', () => {
    it('should display attitude data', () => {
      render(<TelemetryPanel satellite={mockSatellite} />);
      
      expect(screen.getByText('Attitude')).toBeInTheDocument();
      expect(screen.getByText('10.50°')).toBeInTheDocument(); // roll
      expect(screen.getByText('-5.20°')).toBeInTheDocument(); // pitch
      expect(screen.getByText('45.70°')).toBeInTheDocument(); // yaw
      expect(screen.getByText('0.50 °/s')).toBeInTheDocument(); // rate
    });

    it('should display power system data', () => {
      render(<TelemetryPanel satellite={mockSatellite} />);
      
      expect(screen.getByText('Power System')).toBeInTheDocument();
      expect(screen.getByText('85.0%')).toBeInTheDocument(); // battery
      expect(screen.getByText('450.0W')).toBeInTheDocument(); // solar
      expect(screen.getByText('28.5V')).toBeInTheDocument(); // voltage
      expect(screen.getByText('320.0W')).toBeInTheDocument(); // draw
    });

    it('should display thermal data', () => {
      render(<TelemetryPanel satellite={mockSatellite} />);
      
      expect(screen.getByText('Thermal')).toBeInTheDocument();
      expect(screen.getByText('22.5°C')).toBeInTheDocument(); // core
      expect(screen.getByText('45.0°C')).toBeInTheDocument(); // solar
      expect(screen.getByText('18.0°C')).toBeInTheDocument(); // battery
    });

    it('should display communications data', () => {
      render(<TelemetryPanel satellite={mockSatellite} />);
      
      expect(screen.getByText('Communications')).toBeInTheDocument();
      expect(screen.getByText('92.0%')).toBeInTheDocument(); // signal
      expect(screen.getByText('1024.0 kbps')).toBeInTheDocument(); // data rate
      expect(screen.getByText('0.2%')).toBeInTheDocument(); // packet loss
    });
  });

  describe('Status Colors', () => {
    it('should show good status colors for healthy values', () => {
      render(<TelemetryPanel satellite={mockSatellite} />);
      
      const batteryBadge = screen.getByText('85.0%');
      expect(batteryBadge).toHaveClass('text-primary');
      
      const signalBadge = screen.getByText('92.0%');
      expect(signalBadge).toHaveClass('text-primary');
    });

    it('should show warning status colors for medium values', () => {
      const lowBatterySatellite = {
        ...mockSatellite,
        telemetry: {
          ...mockTelemetry,
          power: {
            ...mockTelemetry.power,
            battery: 35.0
          },
          communications: {
            ...mockTelemetry.communications,
            signal: 60.0
          }
        }
      };
      
      render(<TelemetryPanel satellite={lowBatterySatellite} />);
      
      const batteryBadge = screen.getByText('35.0%');
      expect(batteryBadge).toHaveClass('text-yellow-400');
      
      const signalBadge = screen.getByText('60.0%');
      expect(signalBadge).toHaveClass('text-yellow-400');
    });

    it('should show critical status colors for low values', () => {
      const criticalSatellite = {
        ...mockSatellite,
        telemetry: {
          ...mockTelemetry,
          power: {
            ...mockTelemetry.power,
            battery: 15.0
          },
          communications: {
            ...mockTelemetry.communications,
            signal: 25.0
          }
        }
      };
      
      render(<TelemetryPanel satellite={criticalSatellite} />);
      
      const batteryBadge = screen.getByText('15.0%');
      expect(batteryBadge).toHaveClass('text-destructive');
      
      const signalBadge = screen.getByText('25.0%');
      expect(signalBadge).toHaveClass('text-destructive');
    });
  });

  describe('Without Orbital Parameters', () => {
    it('should handle satellite without orbital parameters', () => {
      const satelliteWithoutOrbital = {
        ...mockSatellite,
        orbitalParameters: undefined
      };
      
      render(<TelemetryPanel satellite={satelliteWithoutOrbital} />);
      
      expect(screen.getByText('Current Position')).toBeInTheDocument();
      expect(screen.getByText('System Telemetry')).toBeInTheDocument();
      expect(screen.queryByText('TLE Data')).not.toBeInTheDocument();
      expect(screen.queryByText('Keplerian Elements')).not.toBeInTheDocument();
    });
  });

  describe('Number Formatting', () => {
    it('should format numbers with correct precision', () => {
      render(<TelemetryPanel satellite={mockSatellite} />);
      
      // Check various precision levels
      expect(screen.getByText('45.1234°')).toBeInTheDocument(); // 4 decimal places
      expect(screen.getByText('0.000123')).toBeInTheDocument(); // 6 decimal places
      expect(screen.getByText('15.50000000 rev/day')).toBeInTheDocument(); // 8 decimal places
    });

    it('should handle very small and very large numbers', () => {
      const extremeSatellite = {
        ...mockSatellite,
        orbitalParameters: {
          ...mockOrbitalParameters,
          eccentricity: 0.0000001,
          meanMotion: 999.99999999
        }
      };
      
      render(<TelemetryPanel satellite={extremeSatellite} />);
      
      expect(screen.getByText('0.000000')).toBeInTheDocument();
      expect(screen.getByText('999.99999999 rev/day')).toBeInTheDocument();
    });
  });

  describe('Error Handling', () => {
    it('should handle malformed telemetry data gracefully', () => {
      const malformedSatellite = {
        ...mockSatellite,
        telemetry: {} as any
      };
      
      expect(() => {
        render(<TelemetryPanel satellite={malformedSatellite} />);
      }).not.toThrow();
    });

    it('should handle null telemetry values gracefully', () => {
      const nullTelemetrySatellite = {
        ...mockSatellite,
        telemetry: {
          attitude: { roll: null, pitch: null, yaw: null, rate: null },
          power: { battery: null, solar: null, voltage: null, draw: null },
          thermal: { core: null, solar: null, battery: null },
          communications: { signal: null, dataRate: null, packetLoss: null }
        } as any
      };
      
      render(<TelemetryPanel satellite={nullTelemetrySatellite} />);
      
      expect(screen.getByText('0.00°')).toBeInTheDocument(); // fallback values
      expect(screen.getByText('0.0%')).toBeInTheDocument();
    });
  });
}); 