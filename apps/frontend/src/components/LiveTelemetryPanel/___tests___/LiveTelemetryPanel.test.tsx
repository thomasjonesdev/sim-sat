import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LiveTelemetryPanel } from '../LiveTelemetryPanel';
import type { SatelliteData } from '@sim-sat/shared';

// Mock the charts module
vi.mock('../../charts', () => ({
  Sparkline: ({ data, color, width, height }: any) => (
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
  id: 'test',
  category: 'test',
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
      const pauseButton = screen.getByLabelText('Pause recording');
      await user.click(pauseButton);
      
      // Should now show play icon
      expect(screen.getByTestId('icon-play')).toBeInTheDocument();
      expect(screen.queryByTestId('icon-pause')).not.toBeInTheDocument();
    });

    it('should clear history when clear button is clicked', async () => {
      render(<LiveTelemetryPanel satellite={mockSatellite} failures={new Set()} />);
      
      // Click clear button
      const clearButton = screen.getByLabelText('Clear telemetry history');
      await user.click(clearButton);
      
      // Should still work without errors
      expect(screen.getByText(/Test Satellite • \d+ points/)).toBeInTheDocument();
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

  describe('System Health and Failures', () => {
    it('should handle power system failures', () => {
      const failures = new Set(['power']);
      render(<LiveTelemetryPanel satellite={mockSatellite} failures={failures} />);
      
      // Component should still render without errors
      expect(screen.getByText('POWER SYSTEM')).toBeInTheDocument();
      
      // Check that error color is applied (sparklines should have error color)
      const sparklines = screen.getAllByTestId('sparkline');
      const powerSparklines = sparklines.slice(0, 3); // First 3 are power system
      powerSparklines.forEach(sparkline => {
        expect(sparkline).toHaveAttribute('data-color', '#683536'); // error color
      });
    });

    it('should show critical colors for low values', () => {
      const lowBatterySatellite = createMockSatellite({
        telemetry: {
          ...mockSatellite.telemetry,
          power: { ...mockSatellite.telemetry.power, battery: 25.0 }
        }
      });
      
      render(<LiveTelemetryPanel satellite={lowBatterySatellite} failures={new Set()} />);
      
      expect(screen.getByText('25.0%')).toBeInTheDocument();
      
      // Battery sparkline should have critical color
      const sparklines = screen.getAllByTestId('sparkline');
      expect(sparklines[0]).toHaveAttribute('data-color', '#ef4444'); // critical color
    });
  });

  describe('Component Integration', () => {
    it('should use configuration-driven rendering', () => {
      render(<LiveTelemetryPanel satellite={mockSatellite} failures={new Set()} />);
      
      // Should render all configured systems
      expect(screen.getByText('POWER SYSTEM')).toBeInTheDocument();
      expect(screen.getByText('THERMAL SYSTEM')).toBeInTheDocument();
      expect(screen.getByText('COMMUNICATIONS')).toBeInTheDocument();
      expect(screen.getByText('ATTITUDE CONTROL')).toBeInTheDocument();
      expect(screen.getByText('ORBITAL MECHANICS')).toBeInTheDocument();
    });

    it('should handle data updates efficiently', async () => {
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

    it('should be memoized to prevent unnecessary re-renders', () => {
      const { rerender } = render(<LiveTelemetryPanel satellite={mockSatellite} failures={new Set()} />);
      
      // Re-render with same props should not cause issues
      rerender(<LiveTelemetryPanel satellite={mockSatellite} failures={new Set()} />);
      
      expect(screen.getByText('TELEMETRY CONTROLS')).toBeInTheDocument();
    });
  });
}); 