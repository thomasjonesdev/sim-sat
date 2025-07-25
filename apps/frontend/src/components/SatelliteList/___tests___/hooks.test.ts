import { renderHook } from '@testing-library/react';
import { vi, describe, it, expect } from 'vitest';
import type { SatelliteData } from '@sim-sat/shared';
import { useSatelliteListData } from '../hooks/useSatelliteListData';
import { useSatelliteListActions } from '../hooks/useSatelliteListActions';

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

describe('SatelliteList Hooks', () => {
  describe('useSatelliteListData', () => {
    const mockSatellites = new Map([
      ['ISS (ZARYA)', createMockSatellite('ISS (ZARYA)', { 
        position: { lat: 45, lng: -123, alt: 0.067 }, // ~427km
        color: '#00ff00'
      })],
      ['HUBBLE', createMockSatellite('HUBBLE', { 
        position: { lat: 12, lng: -87, alt: 0.088 }, // ~560km
        color: '#0000ff',
        visible: false
      })],
      ['STARLINK-1', createMockSatellite('STARLINK-1', { 
        position: { lat: -15, lng: 98, alt: 0.035 }, // ~223km
        color: '#ff0000'
      })]
    ]);

    it('should process satellites correctly', () => {
      const { result } = renderHook(() => 
        useSatelliteListData(mockSatellites, 'ISS (ZARYA)')
      );

      expect(result.current.processedSatellites).toHaveLength(3);
      expect(result.current.totalCount).toBe(3);
      expect(result.current.visibleCount).toBe(2); // ISS and STARLINK are visible
      
      const issItem = result.current.processedSatellites.find(item => item.name === 'ISS (ZARYA)');
      expect(issItem?.isSelected).toBe(true);
      expect(issItem?.altitude).toBe('427km');
      expect(issItem?.colorIndicator).toBe('#00ff00');
    });

    it('should filter out satellites without names', () => {
      const satellitesWithEmpty = new Map([
        ['ISS (ZARYA)', createMockSatellite('ISS (ZARYA)')],
        ['', createMockSatellite('')],
        ['  ', createMockSatellite('  ')], // Whitespace only
        ['VALID', createMockSatellite('VALID')]
      ]);

      const { result } = renderHook(() => 
        useSatelliteListData(satellitesWithEmpty, null)
      );

      expect(result.current.processedSatellites).toHaveLength(2);
      expect(result.current.processedSatellites.map(s => s.name)).toEqual(['ISS (ZARYA)', 'VALID']);
    });

    it('should format altitude correctly', () => {
      const { result } = renderHook(() => 
        useSatelliteListData(mockSatellites, null)
      );

      const altitudes = result.current.processedSatellites.map(s => s.altitude);
      expect(altitudes).toContain('427km'); // ISS
      expect(altitudes).toContain('561km'); // HUBBLE (0.088 * 6371 = 560.648 ≈ 561km)
      expect(altitudes).toContain('223km'); // STARLINK
      
      // Test the altitude formatter directly
      expect(result.current.formatAltitude(0.067)).toBe('427km');
    });

    it('should sort by name by default', () => {
      const { result } = renderHook(() => 
        useSatelliteListData(mockSatellites, null)
      );

      const names = result.current.processedSatellites.map(s => s.name);
      expect(names).toEqual(['HUBBLE', 'ISS (ZARYA)', 'STARLINK-1']);
    });

    it('should sort by altitude when specified', () => {
      const { result } = renderHook(() => 
        useSatelliteListData(mockSatellites, null, { sortBy: 'altitude' })
      );

      const names = result.current.processedSatellites.map(s => s.name);
      expect(names).toEqual(['STARLINK-1', 'ISS (ZARYA)', 'HUBBLE']); // Ascending altitude
    });

    it('should sort by visibility when specified', () => {
      const { result } = renderHook(() => 
        useSatelliteListData(mockSatellites, null, { sortBy: 'visibility' })
      );

      const names = result.current.processedSatellites.map(s => s.name);
      // Visible satellites first: ISS and STARLINK, then HUBBLE (hidden)
      expect(names.slice(0, 2)).toContain('ISS (ZARYA)');
      expect(names.slice(0, 2)).toContain('STARLINK-1');
      expect(names[2]).toBe('HUBBLE');
    });

    it('should handle descending sort order', () => {
      const { result } = renderHook(() => 
        useSatelliteListData(mockSatellites, null, { 
          sortBy: 'name', 
          sortOrder: 'desc' 
        })
      );

      const names = result.current.processedSatellites.map(s => s.name);
      expect(names).toEqual(['STARLINK-1', 'ISS (ZARYA)', 'HUBBLE']);
    });

    it('should filter to visible only when specified', () => {
      const { result } = renderHook(() => 
        useSatelliteListData(mockSatellites, null, { filterVisible: true })
      );

      expect(result.current.processedSatellites).toHaveLength(2);
      expect(result.current.processedSatellites.map(s => s.name)).not.toContain('HUBBLE');
    });

    it('should find selected satellite data', () => {
      const { result } = renderHook(() => 
        useSatelliteListData(mockSatellites, 'HUBBLE')
      );

      expect(result.current.selectedSatelliteData?.name).toBe('HUBBLE');
      expect(result.current.selectedSatelliteData?.isSelected).toBe(true);
    });

    it('should return null for selected satellite when none selected', () => {
      const { result } = renderHook(() => 
        useSatelliteListData(mockSatellites, null)
      );

      expect(result.current.selectedSatelliteData).toBeNull();
    });

    it('should update when satellites change', () => {
      const { result, rerender } = renderHook(
        ({ satellites }) => useSatelliteListData(satellites, null),
        { initialProps: { satellites: mockSatellites } }
      );

      expect(result.current.totalCount).toBe(3);

      const newSatellites = new Map([
        ['GPS-1', createMockSatellite('GPS-1')]
      ]);

      rerender({ satellites: newSatellites });

      expect(result.current.totalCount).toBe(1);
      expect(result.current.processedSatellites[0].name).toBe('GPS-1');
    });

    it('should update when selected satellite changes', () => {
      const { result, rerender } = renderHook(
        ({ selected }) => useSatelliteListData(mockSatellites, selected),
        { initialProps: { selected: null } }
      );

      expect(result.current.selectedSatelliteData).toBeNull();

      // @ts-expect-error - mock data
      rerender({ selected: 'ISS (ZARYA)' });

      expect(result.current.selectedSatelliteData?.name).toBe('ISS (ZARYA)');
    });

    it('should handle satellites with missing position data', () => {
      const satellitesWithMissingData = new Map([
        ['NO-POSITION', createMockSatellite('NO-POSITION', { position: undefined })],
        ['WITH-POSITION', createMockSatellite('WITH-POSITION')]
      ]);

      const { result } = renderHook(() => 
        useSatelliteListData(satellitesWithMissingData, null)
      );

      const noPositionItem = result.current.processedSatellites.find(s => s.name === 'NO-POSITION');
      expect(noPositionItem?.altitude).toBe('0km');
      expect(noPositionItem?.altitudeKm).toBe(0);
    });

    it('should use default color when satellite has no color', () => {
      const satelliteWithoutColor = new Map([
        ['NO-COLOR', createMockSatellite('NO-COLOR', { color: undefined })]
      ]);

      const { result } = renderHook(() => 
        useSatelliteListData(satelliteWithoutColor, null)
      );

      expect(result.current.processedSatellites[0].colorIndicator).toBe('#ff4757');
    });
  });

  describe('useSatelliteListActions', () => {
    it('should provide action handlers', () => {
      const mockOnSelect = vi.fn();
      const mockOnToggleVisibility = vi.fn();

      const { result } = renderHook(() => 
        useSatelliteListActions({
          onSelect: mockOnSelect,
          onToggleVisibility: mockOnToggleVisibility
        })
      );

      expect(result.current.handleSelect).toBeInstanceOf(Function);
      expect(result.current.handleToggleVisibility).toBeInstanceOf(Function);
      expect(result.current.canSelect).toBe(true);
      expect(result.current.canToggleVisibility).toBe(true);
    });

    it('should handle satellite selection', () => {
      const mockOnSelect = vi.fn();

      const { result } = renderHook(() => 
        useSatelliteListActions({ onSelect: mockOnSelect })
      );

      result.current.handleSelect('ISS (ZARYA)');

      expect(mockOnSelect).toHaveBeenCalledWith('ISS (ZARYA)');
    });

    it('should handle visibility toggle', () => {
      const mockOnToggleVisibility = vi.fn();

      const { result } = renderHook(() => 
        useSatelliteListActions({ onToggleVisibility: mockOnToggleVisibility })
      );

      result.current.handleToggleVisibility('ISS (ZARYA)', true);

      expect(mockOnToggleVisibility).toHaveBeenCalledWith('ISS (ZARYA)', false); // Toggled
    });

    it('should toggle visibility correctly for hidden satellites', () => {
      const mockOnToggleVisibility = vi.fn();

      const { result } = renderHook(() => 
        useSatelliteListActions({ onToggleVisibility: mockOnToggleVisibility })
      );

      result.current.handleToggleVisibility('HUBBLE', false); // Currently hidden

      expect(mockOnToggleVisibility).toHaveBeenCalledWith('HUBBLE', true); // Show it
    });

    it('should work without handlers', () => {
      const { result } = renderHook(() => useSatelliteListActions());

      expect(result.current.canSelect).toBe(false);
      expect(result.current.canToggleVisibility).toBe(false);

      expect(() => {
        result.current.handleSelect('ISS (ZARYA)');
        result.current.handleToggleVisibility('ISS (ZARYA)', true);
      }).not.toThrow();
    });

    it('should provide correct capability flags', () => {
      const { result: withSelect } = renderHook(() => 
        useSatelliteListActions({ onSelect: vi.fn() })
      );

      const { result: withVisibility } = renderHook(() => 
        useSatelliteListActions({ onToggleVisibility: vi.fn() })
      );

      const { result: withBoth } = renderHook(() => 
        useSatelliteListActions({ 
          onSelect: vi.fn(), 
          onToggleVisibility: vi.fn() 
        })
      );

      expect(withSelect.current.canSelect).toBe(true);
      expect(withSelect.current.canToggleVisibility).toBe(false);

      expect(withVisibility.current.canSelect).toBe(false);
      expect(withVisibility.current.canToggleVisibility).toBe(true);

      expect(withBoth.current.canSelect).toBe(true);
      expect(withBoth.current.canToggleVisibility).toBe(true);
    });

    it('should maintain stable references', () => {
      const mockOnSelect = vi.fn();
      const mockOnToggleVisibility = vi.fn();

      const { result, rerender } = renderHook(() => 
        useSatelliteListActions({
          onSelect: mockOnSelect,
          onToggleVisibility: mockOnToggleVisibility
        })
      );

      const handleSelect1 = result.current.handleSelect;
      const handleToggleVisibility1 = result.current.handleToggleVisibility;

      rerender();

      expect(result.current.handleSelect).toBe(handleSelect1);
      expect(result.current.handleToggleVisibility).toBe(handleToggleVisibility1);
    });
  });
}); 