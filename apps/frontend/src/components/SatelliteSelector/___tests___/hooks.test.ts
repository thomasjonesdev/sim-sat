import { renderHook } from '@testing-library/react';
import { vi, describe, it, expect } from 'vitest';
import type { SatelliteData, TLEItem } from '@sim-sat/shared';
import { useSatelliteStatus } from '../hooks/useSatelliteStatus';
import { useSatelliteList } from '../hooks/useSatelliteList';
import { useSatelliteActions } from '../hooks/useSatelliteActions';

const createMockTLEItem = (overrides?: Partial<TLEItem>): TLEItem => ({
  id: '1',
  name: 'ISS (ZARYA)',
  // @ts-expect-error - mock data
  line1: 'mock line 1',
  line2: 'mock line 2',
  color: '#00ff00',
  category: 'ISS',
  ...overrides
});

const createMockSatelliteData = (overrides?: Partial<SatelliteData>): SatelliteData => ({
  name: 'ISS (ZARYA)',
  active: true,
  visible: true,
  position: { lat: 0, lng: 0, alt: 408 / 6371 }, // ~408km altitude
  velocity: { x: 0, y: 0, z: 0, magnitude: 0 },
  telemetry: {
    power: { battery: 85, voltage: 28.5, solar: 0, draw: 0 },
    // @ts-expect-error - mock data
    thermal: { temperature: 20.5, heater: false, radiator: 0, heaterPower: 0 },
    communications: { signal: 75, dataRate: 9600, packetLoss: 0.1 },
    orientation: { pitch: 0, roll: 0, yaw: 0, pitchRate: 0, rollRate: 0, yawRate: 0 },
    propulsion: { fuel: 95, thrust: 0 }
  },
  failures: new Set(),
  ...overrides
});

describe('SatelliteSelector Hooks', () => {
  describe('useSatelliteStatus', () => {
    it('should return status functions', () => {
      const { result } = renderHook(() => useSatelliteStatus());
      
      expect(result.current.getSatelliteStatus).toBeInstanceOf(Function);
      expect(result.current.getStatusColor).toBeInstanceOf(Function);
      expect(result.current.isHealthySatellite).toBeInstanceOf(Function);
    });

    it('should determine healthy satellite status correctly', () => {
      const { result } = renderHook(() => useSatelliteStatus());
      const tleItem = createMockTLEItem();
      const satelliteData = createMockSatelliteData();
      
      const status = result.current.getSatelliteStatus(tleItem, satelliteData);
      
      expect(status.isHealthy).toBe(true);
      expect(status.isActive).toBe(true);
      expect(status.hasCriticalIssues).toBe(false);
      expect(status.statusColor).toBe('bg-primary');
      expect(status.batteryLevel).toBe(85);
      expect(status.signalLevel).toBe(75);
    });

    it('should detect inactive satellite', () => {
      const { result } = renderHook(() => useSatelliteStatus());
      const tleItem = createMockTLEItem();
      const satelliteData = createMockSatelliteData({ active: false });
      
      const status = result.current.getSatelliteStatus(tleItem, satelliteData);
      
      expect(status.isHealthy).toBe(false);
      expect(status.isActive).toBe(false);
      expect(status.statusColor).toBe('bg-gray-500');
    });

    it('should detect critical battery level', () => {
      const { result } = renderHook(() => useSatelliteStatus({ batteryThreshold: 20 }));
      const tleItem = createMockTLEItem();
      const satelliteData = createMockSatelliteData({
        telemetry: {
          ...createMockSatelliteData().telemetry!,
          power: { battery: 15, voltage: 28.5, solar: 0, draw: 0 }
        }
      });
      
      const status = result.current.getSatelliteStatus(tleItem, satelliteData);
      
      expect(status.isHealthy).toBe(false);
      expect(status.hasCriticalIssues).toBe(true);
      expect(status.statusColor).toBe('bg-red-500');
      expect(status.batteryLevel).toBe(15);
    });

    it('should detect critical signal level', () => {
      const { result } = renderHook(() => useSatelliteStatus({ signalThreshold: 50 }));
      const tleItem = createMockTLEItem();
      const satelliteData = createMockSatelliteData({
        telemetry: {
          ...createMockSatelliteData().telemetry!,
          communications: { signal: 30, dataRate: 9600, packetLoss: 0.1 }
        }
      });
      
      const status = result.current.getSatelliteStatus(tleItem, satelliteData);
      
      expect(status.isHealthy).toBe(false);
      expect(status.hasCriticalIssues).toBe(true);
      expect(status.statusColor).toBe('bg-red-500');
      expect(status.signalLevel).toBe(30);
    });

    it('should handle missing satellite data', () => {
      const { result } = renderHook(() => useSatelliteStatus());
      const tleItem = createMockTLEItem();
      
      const status = result.current.getSatelliteStatus(tleItem);
      
      expect(status.isHealthy).toBe(false);
      expect(status.isActive).toBe(false);
      expect(status.statusColor).toBe('bg-gray-500');
      expect(status.batteryLevel).toBe(100); // Default value
      expect(status.signalLevel).toBe(100); // Default value
    });

    it('should handle missing telemetry data', () => {
      const { result } = renderHook(() => useSatelliteStatus());
      const tleItem = createMockTLEItem();
      const satelliteData = createMockSatelliteData({ telemetry: undefined });
      
      const status = result.current.getSatelliteStatus(tleItem, satelliteData);
      
      expect(status.isHealthy).toBe(true); // Active with default good values
      expect(status.batteryLevel).toBe(100); // Default value
      expect(status.signalLevel).toBe(100); // Default value
    });

    it('should use custom thresholds', () => {
      const { result } = renderHook(() => 
        useSatelliteStatus({ batteryThreshold: 50, signalThreshold: 80 })
      );
      
      const satelliteData = createMockSatelliteData({
        telemetry: {
          ...createMockSatelliteData().telemetry!,
          power: { battery: 60, voltage: 28.5, solar: 0, draw: 0 },
          communications: { signal: 75, dataRate: 9600, packetLoss: 0.1 }
        }
      });
      
      expect(result.current.isHealthySatellite(satelliteData)).toBe(false); // Signal below 80
    });

    it('should return stable references', () => {
      const { result, rerender } = renderHook(() => useSatelliteStatus());
      
      const getSatelliteStatus1 = result.current.getSatelliteStatus;
      const getStatusColor1 = result.current.getStatusColor;
      
      rerender();
      
      expect(result.current.getSatelliteStatus).toBe(getSatelliteStatus1);
      expect(result.current.getStatusColor).toBe(getStatusColor1);
    });
  });

  describe('useSatelliteList', () => {
    const mockTLEItems: TLEItem[] = [
      createMockTLEItem({ id: '1', name: 'ISS (ZARYA)', category: 'ISS' }),
      createMockTLEItem({ id: '2', name: 'HUBBLE', category: 'Telescope' }),
      createMockTLEItem({ id: '3', name: 'STARLINK-1', category: 'Communication' })
    ];

    const mockSatellites = new Map<string, SatelliteData>([
      ['ISS (ZARYA)', createMockSatelliteData({ name: 'ISS (ZARYA)', active: true, visible: true })],
      ['HUBBLE', createMockSatelliteData({ 
        name: 'HUBBLE', 
        active: true, 
        visible: false,
        position: { lat: 0, lng: 0, alt: 547 / 6371 } // ~547km
      })],
      ['STARLINK-1', createMockSatelliteData({ name: 'STARLINK-1', active: false, position: undefined })]
    ]);

    it('should process satellites correctly', () => {
      const { result } = renderHook(() => 
        useSatelliteList(mockTLEItems, mockSatellites, 'ISS (ZARYA)')
      );

      expect(result.current.processedSatellites).toHaveLength(3);
      expect(result.current.selectedSatellite?.tleItem.name).toBe('ISS (ZARYA)');
      expect(result.current.activeSatelliteCount).toBe(2); // ISS and HUBBLE
      expect(result.current.visibleSatelliteCount).toBe(2); // ISS and STARLINK-1 (default visible)
    });

    it('should format altitude correctly', () => {
      const { result } = renderHook(() => 
        useSatelliteList(mockTLEItems, mockSatellites, null)
      );

      const issData = mockSatellites.get('ISS (ZARYA)');
      const altitude = result.current.formatAltitude(issData);
      
      expect(altitude).toBe('408km'); // 408/6371 * 6371 ≈ 408
    });

    it('should fallback to category when no altitude data', () => {
      const { result } = renderHook(() => 
        useSatelliteList(mockTLEItems, mockSatellites, null)
      );

      const tleItem = createMockTLEItem({ category: 'Test Category' });
      const altitude = result.current.formatAltitude(undefined, tleItem);
      
      expect(altitude).toBe('Test Category');
    });

    it('should sort by name ascending by default', () => {
      const { result } = renderHook(() => 
        useSatelliteList(mockTLEItems, mockSatellites, null)
      );

      const names = result.current.processedSatellites.map(s => s.displayName);
      expect(names).toEqual(['HUBBLE', 'ISS (ZARYA)', 'STARLINK-1']);
    });

    it('should sort by altitude when specified', () => {
      const { result } = renderHook(() => 
        useSatelliteList(mockTLEItems, mockSatellites, null, { sortBy: 'altitude' })
      );

      const names = result.current.processedSatellites.map(s => s.displayName);
      // STARLINK-1 (no alt data = 0), ISS (408km), HUBBLE (547km)
      expect(names[0]).toBe('STARLINK-1'); // No altitude (0)
      expect(names[1]).toBe('ISS (ZARYA)'); // Lower altitude
      expect(names[2]).toBe('HUBBLE'); // Higher altitude
    });

    it('should sort by status when specified', () => {
      const { result } = renderHook(() => 
        useSatelliteList(mockTLEItems, mockSatellites, null, { sortBy: 'status', sortOrder: 'desc' })
      );

      const statuses = result.current.processedSatellites.map(s => s.satelliteData?.active);
      
      // Active satellites first when sorting by status desc
      const activeSatellites = statuses.filter(status => status === true);
      const inactiveSatellites = statuses.filter(status => status === false);
      
      expect(activeSatellites.length).toBe(2); // ISS and HUBBLE are active
      expect(inactiveSatellites.length).toBe(1); // STARLINK-1 is inactive
      expect(statuses[0]).toBe(true); // First should be active
      expect(statuses[1]).toBe(true); // Second should be active
      expect(statuses[2]).toBe(false); // Third should be inactive
    });

    it('should filter inactive satellites when specified', () => {
      const { result } = renderHook(() => 
        useSatelliteList(mockTLEItems, mockSatellites, null, { showInactive: false })
      );

      expect(result.current.processedSatellites).toHaveLength(2);
      const names = result.current.processedSatellites.map(s => s.displayName);
      expect(names).not.toContain('STARLINK-1');
    });

    it('should update when inputs change', () => {
      const { result, rerender } = renderHook(
        ({ selected }) => useSatelliteList(mockTLEItems, mockSatellites, selected),
        { initialProps: { selected: null } }
      );

      expect(result.current.selectedSatellite).toBeNull();

      // @ts-expect-error - mock data
      rerender({ selected: 'HUBBLE' });

      expect(result.current.selectedSatellite?.tleItem.name).toBe('HUBBLE');
    });
  });

  describe('useSatelliteActions', () => {
    const mockSatellites = new Map<string, SatelliteData>([
      ['ISS (ZARYA)', createMockSatelliteData({ name: 'ISS (ZARYA)' })]
    ]);

    it('should provide action handlers', () => {
      const mockOnSelect = vi.fn();
      const mockOnToggleVisibility = vi.fn();
      
      const { result } = renderHook(() => 
        useSatelliteActions(mockSatellites, {
          onSelect: mockOnSelect,
          onToggleVisibility: mockOnToggleVisibility
        })
      );

      expect(result.current.handleSatelliteSelect).toBeInstanceOf(Function);
      expect(result.current.handleVisibilityToggle).toBeInstanceOf(Function);
      expect(result.current.handleBulkVisibilityToggle).toBeInstanceOf(Function);
      expect(result.current.canSelect).toBeInstanceOf(Function);
      expect(result.current.canToggleVisibility).toBeInstanceOf(Function);
    });

    it('should handle satellite selection', () => {
      const mockOnSelect = vi.fn();
      
      const { result } = renderHook(() => 
        useSatelliteActions(mockSatellites, { onSelect: mockOnSelect })
      );

      result.current.handleSatelliteSelect('ISS (ZARYA)');
      
      expect(mockOnSelect).toHaveBeenCalledWith('ISS (ZARYA)');
    });

    it('should handle visibility toggle', () => {
      const mockOnToggleVisibility = vi.fn();
      
      const { result } = renderHook(() => 
        useSatelliteActions(mockSatellites, { onToggleVisibility: mockOnToggleVisibility })
      );

      result.current.handleVisibilityToggle('ISS (ZARYA)', true);
      
      expect(mockOnToggleVisibility).toHaveBeenCalledWith('ISS (ZARYA)', false); // Toggled
    });

    it('should handle bulk visibility toggle', () => {
      const mockOnToggleVisibility = vi.fn();
      
      const { result } = renderHook(() => 
        useSatelliteActions(mockSatellites, { onToggleVisibility: mockOnToggleVisibility })
      );

      result.current.handleBulkVisibilityToggle(['ISS (ZARYA)', 'HUBBLE'], true);
      
      expect(mockOnToggleVisibility).toHaveBeenCalledTimes(2);
      expect(mockOnToggleVisibility).toHaveBeenCalledWith('ISS (ZARYA)', true);
      expect(mockOnToggleVisibility).toHaveBeenCalledWith('HUBBLE', true);
    });

    it('should determine if satellite can be selected', () => {
      const { result } = renderHook(() => useSatelliteActions(mockSatellites));

      expect(result.current.canSelect('ISS (ZARYA)')).toBe(true);
      expect(result.current.canSelect('UNKNOWN')).toBe(true); // Can select any
    });

    it('should determine if visibility can be toggled', () => {
      const mockOnToggleVisibility = vi.fn();
      
      const { result } = renderHook(() => 
        useSatelliteActions(mockSatellites, { onToggleVisibility: mockOnToggleVisibility })
      );

      expect(result.current.canToggleVisibility('ISS (ZARYA)')).toBe(true);
    });

    it('should not allow visibility toggle without handler', () => {
      const { result } = renderHook(() => useSatelliteActions(mockSatellites));

      expect(result.current.canToggleVisibility('ISS (ZARYA)')).toBe(false);
    });

    it('should work without handlers', () => {
      const { result } = renderHook(() => useSatelliteActions(mockSatellites));

      expect(() => {
        result.current.handleSatelliteSelect('ISS (ZARYA)');
        result.current.handleVisibilityToggle('ISS (ZARYA)', true);
        result.current.handleBulkVisibilityToggle(['ISS (ZARYA)'], true);
      }).not.toThrow();
    });
  });
}); 