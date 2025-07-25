import { renderHook, act } from '@testing-library/react';
import { vi, describe, it, expect } from 'vitest';
import type { EnhancedTLEItem } from '@sim-sat/shared';
import { useTableState } from '../hooks/useTableState';
import { useTableData } from '../hooks/useTableData';
import { useTableActions } from '../hooks/useTableActions';

const createMockSatellite = (overrides?: Partial<EnhancedTLEItem>): EnhancedTLEItem => ({
  id: '1',
  name: 'ISS (ZARYA)',
  line1: 'mock line 1',
  line2: 'mock line 2',
  color: '#00ff00',
  category: 'stations',
  country: 'US',
  launchDate: '1998-11-20',
  period: 93.2,
  inclination: 51.6,
  apogee: 418,
  perigee: 408,
  lastUpdated: Date.now() - (2 * 24 * 60 * 60 * 1000),
  // @ts-expect-error - mock data
  noradId: '25544',
  isActive: true,
  ...overrides
});

describe('SatelliteDatabase Hooks', () => {
  describe('useTableState', () => {
    it('should initialize with default values', () => {
      const { result } = renderHook(() => useTableState());
      
      expect(result.current.sorting).toEqual([]);
      expect(result.current.columnFilters).toEqual([]);
      expect(result.current.globalFilter).toBe('');
      expect(result.current.showOnlyActive).toBe(false);
      expect(result.current.pagination).toEqual({
        pageIndex: 0,
        pageSize: 50
      });
    });

    it('should initialize with custom options', () => {
      const initialSorting = [{ id: 'name', desc: false }];
      const initialFilters = [{ id: 'category', value: 'stations' }];
      
      const { result } = renderHook(() => 
        useTableState({
          initialPageSize: 25,
          initialSorting,
          initialFilters
        })
      );
      
      expect(result.current.sorting).toEqual(initialSorting);
      expect(result.current.columnFilters).toEqual(initialFilters);
      expect(result.current.pagination.pageSize).toBe(25);
    });

    it('should update sorting state', () => {
      const { result } = renderHook(() => useTableState());
      
      const newSorting = [{ id: 'name', desc: true }];
      
      act(() => {
        result.current.setSorting(newSorting);
      });
      
      expect(result.current.sorting).toEqual(newSorting);
    });

    it('should update global filter', () => {
      const { result } = renderHook(() => useTableState());
      
      act(() => {
        result.current.setGlobalFilter('ISS');
      });
      
      expect(result.current.globalFilter).toBe('ISS');
    });

    it('should update show only active toggle', () => {
      const { result } = renderHook(() => useTableState());
      
      act(() => {
        result.current.setShowOnlyActive(true);
      });
      
      expect(result.current.showOnlyActive).toBe(true);
    });

    it('should update pagination state', () => {
      const { result } = renderHook(() => useTableState());
      
      const newPagination = { pageIndex: 2, pageSize: 100 };
      
      act(() => {
        result.current.setPagination(newPagination);
      });
      
      expect(result.current.pagination).toEqual(newPagination);
    });

    it('should clear all filters', () => {
      const { result } = renderHook(() => useTableState({ initialPageSize: 25 }));
      
      // Set some filters first
      act(() => {
        result.current.setGlobalFilter('test');
        result.current.setShowOnlyActive(true);
        result.current.setSorting([{ id: 'name', desc: true }]);
        result.current.setPagination({ pageIndex: 5, pageSize: 100 });
      });
      
      // Clear all filters
      act(() => {
        result.current.clearAllFilters();
      });
      
      expect(result.current.globalFilter).toBe('');
      expect(result.current.showOnlyActive).toBe(false);
      expect(result.current.sorting).toEqual([]);
      expect(result.current.pagination).toEqual({ pageIndex: 0, pageSize: 25 });
    });

    it('should reset pagination only', () => {
      const { result } = renderHook(() => useTableState());
      
      act(() => {
        result.current.setPagination({ pageIndex: 5, pageSize: 100 });
      });
      
      act(() => {
        result.current.resetPagination();
      });
      
      expect(result.current.pagination).toEqual({ pageIndex: 0, pageSize: 100 });
    });
  });

  describe('useTableData', () => {
    const mockSatellites: EnhancedTLEItem[] = [
      createMockSatellite({ id: '1', name: 'ISS', category: 'stations' }),
      createMockSatellite({ id: '2', name: 'HUBBLE', category: 'science' }),
      createMockSatellite({ id: '3', name: 'STARLINK-1', category: 'communications' })
    ];

    it('should return all satellites when showOnlyActive is false', () => {
      const activeSatellites = new Set(['1', '2']);
      
      const { result } = renderHook(() => 
        useTableData(mockSatellites, activeSatellites, { showOnlyActive: false })
      );
      
      expect(result.current.filteredData).toHaveLength(3);
      expect(result.current.totalCount).toBe(3);
      expect(result.current.activeCount).toBe(2);
    });

    it('should filter to active satellites only when showOnlyActive is true', () => {
      const activeSatellites = new Set(['1', '3']);
      
      const { result } = renderHook(() => 
        useTableData(mockSatellites, activeSatellites, { showOnlyActive: true })
      );
      
      expect(result.current.filteredData).toHaveLength(2);
      expect(result.current.filteredData.map(s => s.id)).toEqual(['1', '3']);
      expect(result.current.totalCount).toBe(3);
      expect(result.current.activeCount).toBe(2);
    });

    it('should return correct data stats', () => {
      const activeSatellites = new Set(['1']);
      
      const { result } = renderHook(() => 
        useTableData(mockSatellites, activeSatellites, { showOnlyActive: true })
      );
      
      const stats = result.current.getDataStats();
      
      expect(stats.total).toBe(3);
      expect(stats.active).toBe(1);
      expect(stats.filtered).toBe(1);
    });

    it('should update when satellites change', () => {
      const activeSatellites = new Set(['1', '2']);
      
      const { result, rerender } = renderHook(
        ({ satellites }) => useTableData(satellites, activeSatellites),
        { initialProps: { satellites: mockSatellites } }
      );
      
      expect(result.current.totalCount).toBe(3);
      
      const newSatellites = [...mockSatellites, createMockSatellite({ id: '4', name: 'GPS' })];
      rerender({ satellites: newSatellites });
      
      expect(result.current.totalCount).toBe(4);
    });

    it('should update when active satellites change', () => {
      const { result, rerender } = renderHook(
        ({ activeSatellites }) => useTableData(mockSatellites, activeSatellites),
        { initialProps: { activeSatellites: new Set(['1']) } }
      );
      
      expect(result.current.activeCount).toBe(1);
      
      rerender({ activeSatellites: new Set(['1', '2', '3']) });
      
      expect(result.current.activeCount).toBe(3);
    });
  });

  describe('useTableActions', () => {
    it('should provide action handlers', () => {
      const mockOnToggleActive = vi.fn();
      const mockOnSelectSatellite = vi.fn();
      const mockOnFollowSatellite = vi.fn();
      const mockOnShowDetails = vi.fn();
      
      const { result } = renderHook(() => 
        useTableActions({
          onToggleActive: mockOnToggleActive,
          onSelectSatellite: mockOnSelectSatellite,
          onFollowSatellite: mockOnFollowSatellite,
          onShowDetails: mockOnShowDetails
        })
      );
      
      expect(result.current.handleToggleActive).toBeInstanceOf(Function);
      expect(result.current.handleSelectSatellite).toBeInstanceOf(Function);
      expect(result.current.handleFollowSatellite).toBeInstanceOf(Function);
      expect(result.current.handleShowDetails).toBeInstanceOf(Function);
    });

    it('should handle toggle active action', () => {
      const mockOnToggleActive = vi.fn();
      
      const { result } = renderHook(() => 
        useTableActions({ onToggleActive: mockOnToggleActive })
      );
      
      result.current.handleToggleActive('1', true);
      
      expect(mockOnToggleActive).toHaveBeenCalledWith('1', true);
    });

    it('should handle select satellite action', () => {
      const mockOnSelectSatellite = vi.fn();
      const satellite = createMockSatellite();
      
      const { result } = renderHook(() => 
        useTableActions({ onSelectSatellite: mockOnSelectSatellite })
      );
      
      result.current.handleSelectSatellite(satellite);
      
      expect(mockOnSelectSatellite).toHaveBeenCalledWith(satellite);
    });

    it('should handle follow satellite action', () => {
      const mockOnFollowSatellite = vi.fn();
      
      const { result } = renderHook(() => 
        useTableActions({ onFollowSatellite: mockOnFollowSatellite })
      );
      
      result.current.handleFollowSatellite('ISS');
      
      expect(mockOnFollowSatellite).toHaveBeenCalledWith('ISS');
    });

    it('should handle show details action', () => {
      const mockOnShowDetails = vi.fn();
      const satellite = createMockSatellite();
      
      const { result } = renderHook(() => 
        useTableActions({ onShowDetails: mockOnShowDetails })
      );
      
      result.current.handleShowDetails(satellite);
      
      expect(mockOnShowDetails).toHaveBeenCalledWith(satellite);
    });

    it('should determine if follow is available', () => {
      const mockOnFollowSatellite = vi.fn();
      const activeSatellites = new Set(['1', '2']);
      
      const { result } = renderHook(() => 
        useTableActions({ onFollowSatellite: mockOnFollowSatellite })
      );
      
      expect(result.current.canFollow('1', activeSatellites)).toBe(true);
      expect(result.current.canFollow('3', activeSatellites)).toBe(false);
    });

    it('should determine if select is available', () => {
      const mockOnSelectSatellite = vi.fn();
      const satellite = createMockSatellite();
      
      const { result } = renderHook(() => 
        useTableActions({ onSelectSatellite: mockOnSelectSatellite })
      );
      
      expect(result.current.canSelect(satellite)).toBe(true);
    });

    it('should determine if show details is available', () => {
      const mockOnShowDetails = vi.fn();
      const satellite = createMockSatellite();
      
      const { result } = renderHook(() => 
        useTableActions({ onShowDetails: mockOnShowDetails })
      );
      
      expect(result.current.canShowDetails(satellite)).toBe(true);
    });

    it('should work without handlers', () => {
      const { result } = renderHook(() => useTableActions());
      
      expect(() => {
        result.current.handleToggleActive('1', true);
        result.current.handleSelectSatellite(createMockSatellite());
        result.current.handleFollowSatellite('ISS');
        result.current.handleShowDetails(createMockSatellite());
      }).not.toThrow();
    });

    it('should return false for capabilities when no handlers provided', () => {
      const { result } = renderHook(() => useTableActions());
      const satellite = createMockSatellite();
      const activeSatellites = new Set(['1']);
      
      expect(result.current.canFollow('1', activeSatellites)).toBe(false);
      expect(result.current.canSelect(satellite)).toBe(false);
      expect(result.current.canShowDetails(satellite)).toBe(false);
    });
  });
}); 