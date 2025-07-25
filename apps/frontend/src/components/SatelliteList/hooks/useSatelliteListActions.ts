import { useCallback } from 'react';

interface UseSatelliteListActionsOptions {
  onSelect?: (name: string) => void;
  onToggleVisibility?: (name: string, visible: boolean) => void;
}

interface UseSatelliteListActionsReturn {
  handleSelect: (name: string) => void;
  handleToggleVisibility: (name: string, currentVisibility: boolean) => void;
  canSelect: boolean;
  canToggleVisibility: boolean;
}

export const useSatelliteListActions = (
  options: UseSatelliteListActionsOptions = {}
): UseSatelliteListActionsReturn => {
  const { onSelect, onToggleVisibility } = options;

  const handleSelect = useCallback((name: string) => {
    onSelect?.(name);
  }, [onSelect]);

  const handleToggleVisibility = useCallback((name: string, currentVisibility: boolean) => {
    // Toggle the visibility state
    const newVisibility = !currentVisibility;
    onToggleVisibility?.(name, newVisibility);
  }, [onToggleVisibility]);

  const canSelect = Boolean(onSelect);
  const canToggleVisibility = Boolean(onToggleVisibility);

  return {
    handleSelect,
    handleToggleVisibility,
    canSelect,
    canToggleVisibility
  };
}; 