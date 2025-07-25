import { useCallback } from 'react';
import type { SatelliteData } from '@sim-sat/shared';

interface UseSatelliteActionsOptions {
  onSelect?: (name: string) => void;
  onToggleVisibility?: (name: string, visible: boolean) => void;
}

interface UseSatelliteActionsReturn {
  handleSatelliteSelect: (name: string) => void;
  handleVisibilityToggle: (name: string, currentVisibility: boolean) => void;
  handleBulkVisibilityToggle: (names: string[], visible: boolean) => void;
  canSelect: (name: string) => boolean;
  canToggleVisibility: (name: string) => boolean;
}

export const useSatelliteActions = (
  satellites: Map<string, SatelliteData>,
  options: UseSatelliteActionsOptions = {}
): UseSatelliteActionsReturn => {
  const { onSelect, onToggleVisibility } = options;

  const handleSatelliteSelect = useCallback((name: string) => {
    onSelect?.(name);
  }, [onSelect]);

  const handleVisibilityToggle = useCallback((name: string, currentVisibility: boolean) => {
    const newVisibility = !currentVisibility;
    onToggleVisibility?.(name, newVisibility);
  }, [onToggleVisibility]);

  const handleBulkVisibilityToggle = useCallback((names: string[], visible: boolean) => {
    names.forEach(name => {
      onToggleVisibility?.(name, visible);
    });
  }, [onToggleVisibility]);

  const canSelect = useCallback((name: string): boolean => {
    // @ts-expect-error - mock data
    const satelliteData = satellites.get(name);
    // Can select any satellite, but typically active ones are preferred
    return true; // Allow selection of any satellite
  }, [satellites]);

  // @ts-expect-error - mock data
  const canToggleVisibility = useCallback((name: string): boolean => {
    // Can toggle visibility of any satellite
    return onToggleVisibility !== undefined;
  }, [onToggleVisibility]);

  return {
    handleSatelliteSelect,
    handleVisibilityToggle,
    handleBulkVisibilityToggle,
    canSelect,
    canToggleVisibility
  };
}; 