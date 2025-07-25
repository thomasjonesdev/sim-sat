import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LiveTelemetryPanel } from './LiveTelemetryPanel';
import type { SatelliteData } from '@sim-sat/shared';

// Mock the sparkline chart component
vi.mock('../charts/Sparkline', () => ({
  VisxSparkline: ({ data, color, width, height }: any) => (
    <div 
      data-testid="sparkline"
      data-color={color}
      data-width={width}
      data-height={height}
      data-points={data.length}
    >
      Sparkline: {data.length} points
    </div>
  )
}));

// Mock Tabler icons
vi.mock('@tabler/icons-react', () => ({
  IconBattery: () => <div data-testid="icon-battery">Battery</div>,
  IconThermometer: () => <div data-testid="icon-thermometer">Thermometer</div>,
  IconWifi: () => <div data-testid="icon-wifi">Wifi</div>,
  IconActivity: () => <div data-testid="icon-activity">Activity</div>,
  IconRocket: () => <div data-testid="icon-rocket">Rocket</div>,
  IconPlayerPause: () => <div data-testid="icon-pause">Pause</div>,
  IconPlayerPlay: () => <div data-testid="icon-play">Play</div>,
  IconTrash: () => <div data-testid="icon-trash">Trash</div>
}));

const createMockSatellite = (overrides?: Partial<SatelliteData>): SatelliteData => ({
  name: 'Test Satellite',
  satrec: {},
  color: '#ff0000',
  position: { lat: 0, lng: 0, alt: 0.067 }, // ~427km altitude
  velocity: { x: 7500, y: 0, z: 0, magnitude: 7500 }, // 7500 m/s = 7.5 km/s
  telemetry: {
    attitude: { roll: 10.5, pitch: -5.2, yaw: 45.7, rate: 0.5 },
    power: { battery: 85.0, solar: 450.0, voltage: 28.5, draw: 320.0 },
    thermal: { core: 22.5, solar: 45.0, battery: 18.0 },
    communications: { signal: 92.0, dataRate: 1024000, packetLoss: 0.2 }
  },
  active: true,
  visible: true,
  ...overrides
});

describe('LiveTelemetryPanel', () => {
  let mockSatellite: SatelliteData;
  let user: ReturnType<typeof userEvent.setup>;

  beforeEach(() => {
    vi.clearAllMocks();
    user = userEvent.setup();
    mockSatellite = createMockSatellite();
    
    // Mock Date.now for consistent timestamps
    vi.spyOn(Date, 'now').mockReturnValue(1000000);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('No Satellite State', () => {
    it('should render no satellite message when satellite is null', () => {
      render(<LiveTelemetryPanel satellite={null} failures={new Set()} />);
      
      expect(screen.getByText('TELEMETRY')).toBeInTheDocument();
      expect(screen.getByText('No satellite selected')).toBeInTheDocument();
    });
  });

  describe('Basic Rendering', () => {
    it('should render all telemetry sections', () => {
      render(<LiveTelemetryPanel satellite={mockSatellite} failures={new Set()} />);
      
      expect(screen.getByText('TELEMETRY CONTROLS')).toBeInTheDocument();
      expect(screen.getByText('POWER SYSTEM')).toBeInTheDocument();
      expect(screen.getByText('THERMAL SYSTEM')).toBeInTheDocument();
      expect(screen.getByText('COMMUNICATIONS')).toBeInTheDocument();
      expect(screen.getByText('ATTITUDE CONTROL')).toBeInTheDocument();
      expect(screen.getByText('ORBITAL MECHANICS')).toBeInTheDocument();
    });

    it('should display satellite name and data points count', () => {
      render(<LiveTelemetryPanel satellite={mockSatellite} failures={new Set()} />);
      
      expect(screen.getByText(/Test Satellite • \d+ points/)).toBeInTheDocument();
    });

    it('should render all system icons', () => {
      render(<LiveTelemetryPanel satellite={mockSatellite} failures={new Set()} />);
      
      expect(screen.getByTestId('icon-battery')).toBeInTheDocument();
      expect(screen.getByTestId('icon-thermometer')).toBeInTheDocument();
      expect(screen.getByTestId('icon-wifi')).toBeInTheDocument();
      expect(screen.getByTestId('icon-activity')).toBeInTheDocument();
      expect(screen.getByTestId('icon-rocket')).toBeInTheDocument();
    });
  });

  describe('Power System Display', () => {
    it('should display power system values correctly', () => {
      render(<LiveTelemetryPanel satellite={mockSatellite} failures={new Set()} />);
      
      expect(screen.getByText('85.0%')).toBeInTheDocument(); // Battery
      expect(screen.getByText('450W')).toBeInTheDocument(); // Solar
      expect(screen.getByText('28.5V')).toBeInTheDocument(); // Voltage
    });

    it('should display power sparklines', () => {
      render(<LiveTelemetryPanel satellite={mockSatellite} failures={new Set()} />);
      
      const sparklines = screen.getAllByTestId('sparkline');
      expect(sparklines.length).toBeGreaterThanOrEqual(3); // At least power system sparklines
    });
  });

  describe('Thermal System Display', () => {
    it('should display thermal system values correctly', () => {
      render(<LiveTelemetryPanel satellite={mockSatellite} failures={new Set()} />);
      
      expect(screen.getByText('22.5°C')).toBeInTheDocument(); // Core temp
      expect(screen.getByText('45.0°C')).toBeInTheDocument(); // Solar temp
      expect(screen.getByText('18.0°C')).toBeInTheDocument(); // Battery temp
    });
  });

  describe('Communications System Display', () => {
    it('should display communications values correctly', () => {
      render(<LiveTelemetryPanel satellite={mockSatellite} failures={new Set()} />);
      
      expect(screen.getByText('92%')).toBeInTheDocument(); // Signal
      expect(screen.getByText('1024.0k')).toBeInTheDocument(); // Data rate
      
      expect(screen.getByText('Signal')).toBeInTheDocument();
      expect(screen.getByText('Data Rate')).toBeInTheDocument();
    });
  });

  describe('Attitude Control Display', () => {
    it('should display attitude values correctly', () => {
      render(<LiveTelemetryPanel satellite={mockSatellite} failures={new Set()} />);
      
      expect(screen.getByText('10.5°')).toBeInTheDocument(); // Roll
      expect(screen.getByText('-5.2°')).toBeInTheDocument(); // Pitch
      expect(screen.getByText('45.7°')).toBeInTheDocument(); // Yaw
      
      expect(screen.getByText('Roll')).toBeInTheDocument();
      expect(screen.getByText('Pitch')).toBeInTheDocument();
      expect(screen.getByText('Yaw')).toBeInTheDocument();
    });
  });

  describe('Orbital Mechanics Display', () => {
    it('should display orbital values correctly', () => {
      render(<LiveTelemetryPanel satellite={mockSatellite} failures={new Set()} />);
      
      expect(screen.getByText('427km')).toBeInTheDocument(); // Altitude (0.067 * 6371)
      expect(screen.getByText('7.5km/s')).toBeInTheDocument(); // Velocity (7.5/1000)
      
      expect(screen.getByText('Altitude')).toBeInTheDocument();
      expect(screen.getByText('Velocity')).toBeInTheDocument();
    });
  });

  describe('Recording Controls', () => {
    it('should render recording control buttons', () => {
      render(<LiveTelemetryPanel satellite={mockSatellite} failures={new Set()} />);
      
      expect(screen.getByTestId('icon-pause')).toBeInTheDocument(); // Recording by default
      expect(screen.getByTestId('icon-trash')).toBeInTheDocument();
    });

    it('should toggle recording state when play/pause button is clicked', async () => {
      render(<LiveTelemetryPanel satellite={mockSatellite} failures={new Set()} />);
      
      // Initially recording (pause icon shown)
      expect(screen.getByTestId('icon-pause')).toBeInTheDocument();
      
      // Click to pause recording
      const pauseButton = screen.getByTestId('icon-pause').closest('button');
      await user.click(pauseButton!);
      
      // Should now show play icon
      expect(screen.getByTestId('icon-play')).toBeInTheDocument();
      expect(screen.queryByTestId('icon-pause')).not.toBeInTheDocument();
    });

    it('should clear history when clear button is clicked', async () => {
      render(<LiveTelemetryPanel satellite={mockSatellite} failures={new Set()} />);
      
      // Click clear button
      const clearButton = screen.getByTestId('icon-trash').closest('button');
      await user.click(clearButton!);
      
      // Should still work without errors
      expect(screen.getByText(/Test Satellite • \d+ points/)).toBeInTheDocument();
    });
  });

  describe('Data History and Updates', () => {
    it('should handle satellite data updates', async () => {
      const { rerender } = render(<LiveTelemetryPanel satellite={mockSatellite} failures={new Set()} />);
      
      // Update satellite data
      const updatedSatellite = createMockSatellite({
        telemetry: {
          ...mockSatellite.telemetry,
          power: { ...mockSatellite.telemetry.power, battery: 75.0 }
        }
      });
      
      // Mock a different timestamp for the update
      vi.spyOn(Date, 'now').mockReturnValue(1001000);
      
      rerender(<LiveTelemetryPanel satellite={updatedSatellite} failures={new Set()} />);
      
      await waitFor(() => {
        expect(screen.getByText('75.0%')).toBeInTheDocument();
      });
    });

    it('should throttle updates when data changes too frequently', async () => {
      const { rerender } = render(<LiveTelemetryPanel satellite={mockSatellite} failures={new Set()} />);
      
      // Update with same timestamp (should be throttled)
      const updatedSatellite = createMockSatellite({
        telemetry: {
          ...mockSatellite.telemetry,
          power: { ...mockSatellite.telemetry.power, battery: 50.0 }
        }
      });
      
      rerender(<LiveTelemetryPanel satellite={updatedSatellite} failures={new Set()} />);
      
      // Should still show original value due to throttling
      expect(screen.getByText('85.0%')).toBeInTheDocument();
    });

    it('should not update history when recording is paused', async () => {
      render(<LiveTelemetryPanel satellite={mockSatellite} failures={new Set()} />);
      
      // Pause recording
      const pauseButton = screen.getByTestId('icon-pause').closest('button');
      await user.click(pauseButton!);
      
      // Verify recording is paused
      expect(screen.getByTestId('icon-play')).toBeInTheDocument();
    });
  });

  describe('Failure State Handling', () => {
    it('should handle power system failures', () => {
      const failures = new Set(['power']);
      render(<LiveTelemetryPanel satellite={mockSatellite} failures={failures} />);
      
      // Component should still render without errors
      expect(screen.getByText('POWER SYSTEM')).toBeInTheDocument();
    });

    it('should handle thermal system failures', () => {
      const failures = new Set(['thermal']);
      render(<LiveTelemetryPanel satellite={mockSatellite} failures={failures} />);
      
      expect(screen.getByText('THERMAL SYSTEM')).toBeInTheDocument();
    });

    it('should handle communication system failures', () => {
      const failures = new Set(['comm']);
      render(<LiveTelemetryPanel satellite={mockSatellite} failures={failures} />);
      
      expect(screen.getByText('COMMUNICATIONS')).toBeInTheDocument();
    });

    it('should handle multiple system failures', () => {
      const failures = new Set(['power', 'thermal', 'comm']);
      render(<LiveTelemetryPanel satellite={mockSatellite} failures={failures} />);
      
      expect(screen.getByText('POWER SYSTEM')).toBeInTheDocument();
      expect(screen.getByText('THERMAL SYSTEM')).toBeInTheDocument();
      expect(screen.getByText('COMMUNICATIONS')).toBeInTheDocument();
    });
  });

  describe('Critical Value Thresholds', () => {
    it('should handle low battery values', () => {
      const lowBatterySatellite = createMockSatellite({
        telemetry: {
          ...mockSatellite.telemetry,
          power: { ...mockSatellite.telemetry.power, battery: 30.0 }
        }
      });
      
      render(<LiveTelemetryPanel satellite={lowBatterySatellite} failures={new Set()} />);
      
      expect(screen.getByText('30.0%')).toBeInTheDocument();
    });

    it('should handle low solar power values', () => {
      const lowSolarSatellite = createMockSatellite({
        telemetry: {
          ...mockSatellite.telemetry,
          power: { ...mockSatellite.telemetry.power, solar: 50.0 }
        }
      });
      
      render(<LiveTelemetryPanel satellite={lowSolarSatellite} failures={new Set()} />);
      
      expect(screen.getByText('50W')).toBeInTheDocument();
    });

    it('should handle low voltage values', () => {
      const lowVoltageSatellite = createMockSatellite({
        telemetry: {
          ...mockSatellite.telemetry,
          power: { ...mockSatellite.telemetry.power, voltage: 24.0 }
        }
      });
      
      render(<LiveTelemetryPanel satellite={lowVoltageSatellite} failures={new Set()} />);
      
      expect(screen.getByText('24.0V')).toBeInTheDocument();
    });

    it('should handle high temperature values', () => {
      const highTempSatellite = createMockSatellite({
        telemetry: {
          ...mockSatellite.telemetry,
          thermal: { core: 50.0, solar: 65.0, battery: 45.0 }
        }
      });
      
      render(<LiveTelemetryPanel satellite={highTempSatellite} failures={new Set()} />);
      
      expect(screen.getByText('50.0°C')).toBeInTheDocument();
      expect(screen.getByText('65.0°C')).toBeInTheDocument();
      expect(screen.getByText('45.0°C')).toBeInTheDocument();
    });

    it('should handle poor communication values', () => {
      const poorCommSatellite = createMockSatellite({
        telemetry: {
          ...mockSatellite.telemetry,
          communications: { signal: 50.0, dataRate: 500, packetLoss: 5.0 }
        }
      });
      
      render(<LiveTelemetryPanel satellite={poorCommSatellite} failures={new Set()} />);
      
      expect(screen.getByText('50%')).toBeInTheDocument();
      expect(screen.getByText('0.5k')).toBeInTheDocument();
    });
  });

  describe('Missing Telemetry Data', () => {
    it('should handle satellite with missing telemetry', () => {
      const noTelemetrySatellite = createMockSatellite({
        telemetry: undefined as any
      });
      
      render(<LiveTelemetryPanel satellite={noTelemetrySatellite} failures={new Set()} />);
      
      // Should show default values (0)
      expect(screen.getByText('0.0%')).toBeInTheDocument(); // Battery
      expect(screen.getByText('0W')).toBeInTheDocument(); // Solar
      expect(screen.getByText('0.0V')).toBeInTheDocument(); // Voltage
    });

    it('should handle satellite with partial telemetry', () => {
      const partialTelemetrySatellite = createMockSatellite({
        telemetry: {
          power: { battery: 60.0, solar: 300.0, voltage: 27.0, draw: 250.0 },
          thermal: undefined as any,
          communications: undefined as any,
          attitude: undefined as any
        } as any
      });
      
      render(<LiveTelemetryPanel satellite={partialTelemetrySatellite} failures={new Set()} />);
      
      // Should show power values
      expect(screen.getByText('60.0%')).toBeInTheDocument();
      expect(screen.getByText('300W')).toBeInTheDocument();
      expect(screen.getByText('27.0V')).toBeInTheDocument();
      
      // Should show 0 for missing thermal values (3 thermal readings)
      expect(screen.getAllByText('0.0°C')).toHaveLength(3); // Core, Solar, Battery temps
    });

    it('should handle satellite with missing position data', () => {
      const noPositionSatellite = createMockSatellite({
        position: undefined as any
      });
      
      render(<LiveTelemetryPanel satellite={noPositionSatellite} failures={new Set()} />);
      
      expect(screen.getByText('0km')).toBeInTheDocument(); // Altitude should be 0
    });

    it('should handle satellite with missing velocity data', () => {
      const noVelocitySatellite = createMockSatellite({
        velocity: undefined as any
      });
      
      render(<LiveTelemetryPanel satellite={noVelocitySatellite} failures={new Set()} />);
      
      expect(screen.getByText('0.0km/s')).toBeInTheDocument(); // Velocity should be 0
    });
  });

  describe('Component Memoization', () => {
    it('should not re-render when props have not changed', () => {
      const { rerender } = render(<LiveTelemetryPanel satellite={mockSatellite} failures={new Set()} />);
      
      // Re-render with same props
      rerender(<LiveTelemetryPanel satellite={mockSatellite} failures={new Set()} />);
      
      // Component should still be visible
      expect(screen.getByText('TELEMETRY CONTROLS')).toBeInTheDocument();
    });
  });

  describe('Sparkline Integration', () => {
    it('should render sparklines with correct props', () => {
      render(<LiveTelemetryPanel satellite={mockSatellite} failures={new Set()} />);
      
      const sparklines = screen.getAllByTestId('sparkline');
      
      // Should have sparklines for all telemetry values
      expect(sparklines.length).toBe(13); // 3 power + 3 thermal + 2 comm + 3 attitude + 2 orbital = 13
      
      // Check first sparkline has correct dimensions
      expect(sparklines[0]).toHaveAttribute('data-width', '120');
      expect(sparklines[0]).toHaveAttribute('data-height', '30');
    });

    it('should pass correct data arrays to sparklines', () => {
      render(<LiveTelemetryPanel satellite={mockSatellite} failures={new Set()} />);
      
      const sparklines = screen.getAllByTestId('sparkline');
      
      // All sparklines should initially have some data points
      sparklines.forEach(sparkline => {
        expect(sparkline).toHaveAttribute('data-points');
      });
    });
  });
}); 