import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SatelliteList } from './SatelliteList';
import type { SatelliteData } from '@sim-sat/shared';

const createMockSatellite = (name: string, overrides: Partial<SatelliteData> = {}): SatelliteData => ({
  name,
  satrec: {},
  color: '#ff4757',
  position: { lat: 45, lng: -123, alt: 0.067 },
  velocity: { x: 3.2, y: -1.5, z: 6.8, magnitude: 7.68 },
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

const mockSatellites = new Map([
  ['ISS (ZARYA)', createMockSatellite('ISS (ZARYA)', { position: { lat: 45, lng: -123, alt: 0.067 } })],
  ['NOAA-18', createMockSatellite('NOAA-18', { visible: false, position: { lat: 12, lng: -87, alt: 0.052 } })],
  ['STARLINK-1007', createMockSatellite('STARLINK-1007', { color: '#2ed573', position: { lat: -15, lng: 98, alt: 0.035 } })]
]);

const defaultProps = {
  satellites: mockSatellites,
  selectedSatellite: null,
  onSelect: vi.fn(),
  onToggleVisibility: vi.fn()
};

describe('SatelliteList', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the satellite fleet title and all satellites', () => {
    render(<SatelliteList {...defaultProps} />);
    
    expect(screen.getByText('SATELLITE FLEET')).toBeInTheDocument();
    expect(screen.getByText('ISS (ZARYA)')).toBeInTheDocument();
    expect(screen.getByText('NOAA-18')).toBeInTheDocument();
    expect(screen.getByText('STARLINK-1007')).toBeInTheDocument();
  });

  it('shows selected satellite indicator', () => {
    render(<SatelliteList {...defaultProps} selectedSatellite="ISS (ZARYA)" />);
    
    expect(screen.getByText('SELECTED: ISS (ZARYA)')).toBeInTheDocument();
    expect(screen.getByText('➤')).toBeInTheDocument();
  });

  it('calls onSelect when a satellite is clicked', async () => {
    const user = userEvent.setup();
    render(<SatelliteList {...defaultProps} />);
    
    await user.click(screen.getByText('ISS (ZARYA)'));
    
    expect(defaultProps.onSelect).toHaveBeenCalledWith('ISS (ZARYA)');
  });

  it('displays satellite altitudes correctly', () => {
    render(<SatelliteList {...defaultProps} />);
    
    // Check each satellite has its specific altitude
    expect(screen.getByText('427km')).toBeInTheDocument(); // ISS at 0.067
    expect(screen.getByText('331km')).toBeInTheDocument(); // NOAA-18 at 0.052
    expect(screen.getByText('223km')).toBeInTheDocument(); // STARLINK at 0.035
  });

  it('toggles visibility when visibility button is clicked', async () => {
    const user = userEvent.setup();
    render(<SatelliteList {...defaultProps} />);
    
    const visibilityButtons = screen.getAllByRole('button');
    await user.click(visibilityButtons[0]); // Click first satellite's visibility button
    
    expect(defaultProps.onToggleVisibility).toHaveBeenCalledWith('ISS (ZARYA)', false);
    expect(defaultProps.onSelect).not.toHaveBeenCalled(); // Should not trigger selection
  });

  it('displays correct visibility icons', () => {
    render(<SatelliteList {...defaultProps} />);
    
    // Check that both types of visibility buttons exist
    expect(screen.getAllByTitle('Hide satellite')).toHaveLength(2); // For visible satellites (ISS and STARLINK)
    expect(screen.getAllByTitle('Show satellite')).toHaveLength(1); // For hidden satellites (NOAA-18)
  });

  it('handles empty satellite list gracefully', () => {
    render(<SatelliteList {...defaultProps} satellites={new Map()} />);
    
    expect(screen.getByText('SATELLITE FLEET')).toBeInTheDocument();
    expect(screen.queryByText('ISS (ZARYA)')).not.toBeInTheDocument();
  });

  it('filters out satellites without names', () => {
    const satellitesWithEmpty = new Map([
      ['ISS (ZARYA)', createMockSatellite('ISS (ZARYA)')],
      ['', createMockSatellite('')]
    ]);
    
    render(<SatelliteList {...defaultProps} satellites={satellitesWithEmpty} />);
    
    expect(screen.getByText('ISS (ZARYA)')).toBeInTheDocument();
    expect(screen.queryByText('➤')).not.toBeInTheDocument(); // No empty satellite should be rendered
  });
}); 