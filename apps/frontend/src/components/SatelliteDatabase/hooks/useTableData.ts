import { useMemo } from 'react';
import type { EnhancedTLEItem } from '@sim-sat/shared';

interface UseTableDataOptions {
  showOnlyActive?: boolean;
}

interface UseTableDataReturn {
  filteredData: EnhancedTLEItem[];
  totalCount: number;
  activeCount: number;
  getDataStats: () => {
    total: number;
    active: number;
    filtered: number;
  };
}

export const useTableData = (
  satellites: EnhancedTLEItem[],
  activeSatellites: Set<string>,
  options: UseTableDataOptions = {}
): UseTableDataReturn => {
  const { showOnlyActive = false } = options;

  const filteredData = useMemo(() => {
    if (!showOnlyActive) return satellites;
    return satellites.filter(sat => activeSatellites.has(sat.id));
  }, [satellites, activeSatellites, showOnlyActive]);

  const totalCount = useMemo(() => satellites.length, [satellites.length]);

  const activeCount = useMemo(() => {
    return satellites.filter(sat => activeSatellites.has(sat.id)).length;
  }, [satellites, activeSatellites]);

  const getDataStats = useMemo(() => {
    return () => ({
      total: totalCount,
      active: activeCount,
      filtered: filteredData.length
    });
  }, [totalCount, activeCount, filteredData.length]);

  return {
    filteredData,
    totalCount,
    activeCount,
    getDataStats
  };
}; 