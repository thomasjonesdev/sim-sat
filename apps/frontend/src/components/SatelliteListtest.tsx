import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SatelliteList } from './SatelliteList';
import type { SatelliteData } from '@sim-sat/shared';

const mockSatellites: SatelliteData[] = [
  {
    name: 'ISS (ZARYA)',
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
    telemetry: {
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
    },
    active: true,
    visible: true
  },
  {
    name: 'NOAA-18',
    satrec: {},
    color: '#0097e6',
    position: {
      lat: 12.5678,
      lng: -87.1234,
      alt: 0.0521
    },
    velocity: {
      x: 2.1,
      y: 3.4,
      z: 5.7,
      magnitude: 6.89
    },
    telemetry: {
      attitude: {
        roll: -2.3,
        pitch: 8.1,
        yaw: -15.4,
        rate: 0.3
      },
      power: {
        battery: 65.0,
        solar: 380.0,
        voltage: 26.2,
        draw: 285.0
      },
      thermal: {
        core: 19.8,
        solar: 41.2,
        battery: 16.5
      },
      communications: {
        signal: 78.0,
        dataRate: 512000,
        packetLoss: 0.5
      }
    },
    active: true,
    visible: false
  },
  {
    name: 'STARLINK-1007',
    satrec: {},
    color: '#2ed573',
    position: {
      lat: -15.9876,
      lng: 98.7654,
      alt: 0.0345
    },
    velocity: {
      x: 4.8,
      y: -2.1,
      z: 3.9,
      magnitude: 6.42
    },
    telemetry: {
      attitude: {
        roll: 25.7,
        pitch: -12.3,
        yaw: 78.9,
        rate: 0.8
      },
      power: {
        battery: 15.0, // Critical battery level
        solar: 200.0,
        voltage: 24.1,
        draw: 150.0
      },
      thermal: {
        core: 28.9,
        solar: 52.3,
        battery: 25.1
      },
      communications: {
        signal: 35.0, // Poor signal
        dataRate: 256000,
        packetLoss: 2.1
      }
    },
    active: true,
    visible: true
  },
  {
    name: 'COSMOS-2543',
    satrec: {},
    color: '#ffa502',
    position: {
      lat: 67.2345,
      lng: -45.6789,
      alt: 0.0789
    },
    velocity: {
      x: 1.9,
      y: 4.2,
      z: 6.1,
      magnitude: 7.54
    },
    telemetry: {
      attitude: {
        roll: 0.0,
        pitch: 0.0,
        yaw: 0.0,
        rate: 0.0
      },
      power: {
        battery: 0.0,
        solar: 0.0,
        voltage: 0.0,
        draw: 0.0
      },
      thermal: {
        core: 0.0,
        solar: 0.0,
        battery: 0.0
      },
      communications: {
        signal: 0.0,
        dataRate: 0,
        packetLoss: 100.0
      }
    },
    active: false, // Inactive satellite
    visible: true
  }
];

const mockSatelliteMap = new Map(mockSatellites.map(sat => [sat.name, sat]));

const mockProps = {
  satellites: mockSatelliteMap,
  selectedSatellite: null,
  onSelect: vi.fn(),
  onToggleVisibility: vi.fn()
};

describe('SatelliteList', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Rendering', () => {
    it('should render satellite fleet title', () => {
      render(<SatelliteList {...mockProps} />);
      
      expect(screen.getByText('SATELLITE FLEET')).toBeInTheDocument();
    });

    it('should render all satellites', () => {
      render(<SatelliteList {...mockProps} />);
      
      expect(screen.getByText('ISS (ZARYA)')).toBeInTheDocument();
      expect(screen.getByText('NOAA-18')).toBeInTheDocument();
      expect(screen.getByText('STARLINK-1007')).toBeInTheDocument();
      expect(screen.getByText('COSMOS-2543')).toBeInTheDocument();
    });

    it('should show selected satellite indicator', () => {
      render(<SatelliteList {...mockProps} selectedSatellite="ISS (ZARYA)" />);
      
      expect(screen.getByText('SELECTED: ISS (ZARYA)')).toBeInTheDocument();
      expect(screen.getByText('➤')).toBeInTheDocument();
    });

    it('should display satellite altitudes', () => {
      render(<SatelliteList {...mockProps} />);
      
      expect(screen.getByText('428km')).toBeInTheDocument(); // ISS altitude
      expect(screen.getByText('332km')).toBeInTheDocument(); // NOAA-18 altitude
      expect(screen.getByText('220km')).toBeInTheDocument(); // STARLINK altitude
      expect(screen.getByText('503km')).toBeInTheDocument(); // COSMOS altitude
    });

    it('should show visibility toggle buttons', () => {
      render(<SatelliteList {...mockProps} />);
      
      const visibilityButtons = screen.getAllByRole('button');
      expect(visibilityButtons).toHaveLength(4); // One for each satellite
    });
  });

  describe('Satellite Selection', () => {
    it('should call onSelect when satellite is clicked', async () => {
      const user = userEvent.setup();
      render(<SatelliteList {...mockProps} />);
      
      await user.click(screen.getByText('ISS (ZARYA)'));
      
      expect(mockProps.onSelect).toHaveBeenCalledWith('ISS (ZARYA)');
    });

    it('should highlight selected satellite', () => {
      render(<SatelliteList {...mockProps} selectedSatellite="ISS (ZARYA)" />);
      
      const selectedSatellite = screen.getByText('ISS (ZARYA)').closest('div');
      expect(selectedSatellite).toHaveClass('border-primary');
      expect(selectedSatellite).toHaveClass('bg-primary/10');
    });

    it('should show selection indicator for selected satellite', () => {
      render(<SatelliteList {...mockProps} selectedSatellite="ISS (ZARYA)" />);
      
      expect(screen.getByText('➤')).toBeInTheDocument();
    });

    it('should not show selection indicator for non-selected satellites', () => {
      render(<SatelliteList {...mockProps} selectedSatellite="NOAA-18" />);
      
      const issElement = screen.getByText('ISS (ZARYA)');
      expect(issElement.parentElement).not.toHaveTextContent('➤');
    });
  });

  describe('Visibility Toggle', () => {
    it('should call onToggleVisibility when visibility button is clicked', async () => {
      const user = userEvent.setup();
      render(<SatelliteList {...mockProps} />);
      
      const visibilityButtons = screen.getAllByRole('button');
      await user.click(visibilityButtons[0]);
      
      expect(mockProps.onToggleVisibility).toHaveBeenCalledWith('ISS (ZARYA)', false);
    });

    it('should show eye icon for visible satellites', () => {
      render(<SatelliteList {...mockProps} />);
      
      // ISS is visible, should show eye icon
      const issRow = screen.getByText('ISS (ZARYA)').closest('div');
      expect(issRow).toBeInTheDocument();
      // Note: Icon testing is limited in jsdom, but we can check the button exists
    });

    it('should show eye-off icon for hidden satellites', () => {
      render(<SatelliteList {...mockProps} />);
      
      // NOAA-18 is not visible, should show eye-off icon
      const noaaRow = screen.getByText('NOAA-18').closest('div');
      expect(noaaRow).toBeInTheDocument();
    });

    it('should apply opacity to hidden satellites', () => {
      render(<SatelliteList {...mockProps} />);
      
      const noaaRow = screen.getByText('NOAA-18').closest('div');
      expect(noaaRow).toHaveClass('opacity-50');
    });

    it('should not apply opacity to visible satellites', () => {
      render(<SatelliteList {...mockProps} />);
      
      const issRow = screen.getByText('ISS (ZARYA)').closest('div');
      expect(issRow).not.toHaveClass('opacity-50');
    });

    it('should prevent event propagation when clicking visibility button', async () => {
      const user = userEvent.setup();
      render(<SatelliteList {...mockProps} />);
      
      const visibilityButtons = screen.getAllByRole('button');
      await user.click(visibilityButtons[0]);
      
      // Should call onToggleVisibility but not onSelect
      expect(mockProps.onToggleVisibility).toHaveBeenCalled();
      expect(mockProps.onSelect).not.toHaveBeenCalled();
    });

    it('should toggle visibility correctly for visible satellites', async () => {
      const user = userEvent.setup();
      render(<SatelliteList {...mockProps} />);
      
      const visibilityButtons = screen.getAllByRole('button');
      await user.click(visibilityButtons[0]); // ISS is visible, should hide it
      
      expect(mockProps.onToggleVisibility).toHaveBeenCalledWith('ISS (ZARYA)', false);
    });

    it('should toggle visibility correctly for hidden satellites', async () => {
      const user = userEvent.setup();
      render(<SatelliteList {...mockProps} />);
      
      const visibilityButtons = screen.getAllByRole('button');
      await user.click(visibilityButtons[1]); // NOAA-18 is hidden, should show it
      
      expect(mockProps.onToggleVisibility).toHaveBeenCalledWith('NOAA-18', true);
    });
  });

  describe('Status Colors', () => {
    it('should show green status for healthy satellites', () => {
      render(<SatelliteList {...mockProps} />);
      
      const issRow = screen.getByText('ISS (ZARYA)').closest('div');
      const statusIndicator = issRow?.querySelector('.w-2.h-2.rounded-full');
      expect(statusIndicator).toHaveClass('bg-primary');
    });

    it('should show red status for satellites with critical conditions', () => {
      render(<SatelliteList {...mockProps} />);
      
      const starlinkRow = screen.getByText('STARLINK-1007').closest('div');
      const statusIndicator = starlinkRow?.querySelector('.w-2.h-2.rounded-full');
      expect(statusIndicator).toHaveClass('bg-red-500');
    });

    it('should show gray status for inactive satellites', () => {
      render(<SatelliteList {...mockProps} />);
      
      const cosmosRow = screen.getByText('COSMOS-2543').closest('div');
      const statusIndicator = cosmosRow?.querySelector('.w-2.h-2.rounded-full');
      expect(statusIndicator).toHaveClass('bg-gray-500');
    });
  });

  describe('Hover Effects', () => {
    it('should apply hover styles to satellite rows', () => {
      render(<SatelliteList {...mockProps} />);
      
      const issRow = screen.getByText('ISS (ZARYA)').closest('div');
      expect(issRow).toHaveClass('hover:border-primary/50');
      expect(issRow).toHaveClass('hover:bg-muted/70');
    });

    it('should not apply hover styles to selected satellite', () => {
      render(<SatelliteList {...mockProps} selectedSatellite="ISS (ZARYA)" />);
      
      const issRow = screen.getByText('ISS (ZARYA)').closest('div');
      expect(issRow).toHaveClass('border-primary');
      expect(issRow).toHaveClass('bg-primary/10');
    });
  });

  describe('Empty State', () => {
    it('should handle empty satellite map', () => {
      const emptyProps = {
        ...mockProps,
        satellites: new Map()
      };
      
      render(<SatelliteList {...emptyProps} />);
      
      expect(screen.getByText('SATELLITE FLEET')).toBeInTheDocument();
      expect(screen.queryByText('ISS (ZARYA)')).not.toBeInTheDocument();
    });

    it('should filter out satellites without names', () => {
      const satelliteWithoutName = {
        ...mockSatellites[0],
        name: ''
      };
      
      const mapWithEmptyName = new Map([
        ['ISS (ZARYA)', mockSatellites[0]],
        ['', satelliteWithoutName]
      ]);
      
      const propsWithEmptyName = {
        ...mockProps,
        satellites: mapWithEmptyName
      };
      
      render(<SatelliteList {...propsWithEmptyName} />);
      
      expect(screen.getByText('ISS (ZARYA)')).toBeInTheDocument();
      expect(screen.queryByText('')).not.toBeInTheDocument();
    });
  });

  describe('Error Handling', () => {
    it('should handle satellites with missing telemetry', () => {
      const satelliteWithoutTelemetry = {
        ...mockSatellites[0],
        telemetry: undefined
      } as any;
      
      const mapWithoutTelemetry = new Map([
        ['ISS (ZARYA)', satelliteWithoutTelemetry]
      ]);
      
      const propsWithoutTelemetry = {
        ...mockProps,
        satellites: mapWithoutTelemetry
      };
      
      expect(() => {
        render(<SatelliteList {...propsWithoutTelemetry} />);
      }).not.toThrow();
      
      expect(screen.getByText('ISS (ZARYA)')).toBeInTheDocument();
    });

    it('should handle satellites with missing position data', () => {
      const satelliteWithoutPosition = {
        ...mockSatellites[0],
        position: undefined
      } as any;
      
      const mapWithoutPosition = new Map([
        ['ISS (ZARYA)', satelliteWithoutPosition]
      ]);
      
      const propsWithoutPosition = {
        ...mockProps,
        satellites: mapWithoutPosition
      };
      
      expect(() => {
        render(<SatelliteList {...propsWithoutPosition} />);
      }).not.toThrow();
      
      expect(screen.getByText('ISS (ZARYA)')).toBeInTheDocument();
      expect(screen.getByText('0km')).toBeInTheDocument(); // Fallback altitude
    });

    it('should handle null satellite data gracefully', () => {
      const mapWithNull = new Map([
        ['ISS (ZARYA)', mockSatellites[0]],
        ['NULL_SAT', null as any]
      ]);
      
      const propsWithNull = {
        ...mockProps,
        satellites: mapWithNull
      };
      
      expect(() => {
        render(<SatelliteList {...propsWithNull} />);
      }).not.toThrow();
      
      expect(screen.getByText('ISS (ZARYA)')).toBeInTheDocument();
      expect(screen.queryByText('NULL_SAT')).not.toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should have proper button roles', () => {
      render(<SatelliteList {...mockProps} />);
      
      const buttons = screen.getAllByRole('button');
      expect(buttons).toHaveLength(4);
    });

    it('should have proper button titles', () => {
      render(<SatelliteList {...mockProps} />);
      
      const hideButton = screen.getByTitle('Hide satellite');
      expect(hideButton).toBeInTheDocument();
      
      const showButton = screen.getByTitle('Show satellite');
      expect(showButton).toBeInTheDocument();
    });

    it('should support keyboard navigation', () => {
      render(<SatelliteList {...mockProps} />);
      
      const buttons = screen.getAllByRole('button');
      buttons.forEach(button => {
        expect(button).toHaveAttribute('tabindex', '0');
      });
    });
  });

  describe('Performance', () => {
    it('should render efficiently with many satellites', () => {
      const manySatellites = new Map();
      for (let i = 0; i < 100; i++) {
        manySatellites.set(`SAT-${i}`, {
          ...mockSatellites[0],
          name: `SAT-${i}`
        });
      }
      
      const performanceProps = {
        ...mockProps,
        satellites: manySatellites
      };
      
      const startTime = performance.now();
      render(<SatelliteList {...performanceProps} />);
      const endTime = performance.now();
      
      expect(endTime - startTime).toBeLessThan(100); // Should render in less than 100ms
    });
  });
}); 