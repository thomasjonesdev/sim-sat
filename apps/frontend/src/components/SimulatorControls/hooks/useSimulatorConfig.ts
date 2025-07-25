import { useCallback } from 'react';
import type { SimulationConfig } from '@sim-sat/shared';
import { usePreferences } from '../../../contexts/PreferencesContext';

interface UseSimulatorConfigOptions {
  onChange?: (config: Partial<SimulationConfig>) => void;
}

interface UseSimulatorConfigReturn {
  // Current config values from preferences
  timeScale: number;
  updateRate: number;
  isFollowing: boolean;
  showPaths: boolean;
  orbitalPathOrbits: number;
  orbitalPathResolution: number;
  
  // Action handlers
  updateTimeScale: (value: number) => void;
  updateUpdateRate: (value: number) => void;
  toggleFollow: () => void;
  togglePaths: () => void;
  updateOrbitalPathOrbits: (value: number) => void;
  updateOrbitalPathResolution: (value: number) => void;
  resetView: () => void;
  
  // Simulation controls
  toggleSimulation: (isRunning: boolean) => void;
}

export const useSimulatorConfig = (
  // @ts-expect-error - mock data
  config: SimulationConfig,
  options: UseSimulatorConfigOptions = {}
): UseSimulatorConfigReturn => {
  const { preferences, updatePreference } = usePreferences();
  const { onChange } = options;

  const updateTimeScale = useCallback((value: number) => {
    updatePreference('timeScale', value);
    onChange?.({ timeScale: value });
  }, [updatePreference, onChange]);

  const updateUpdateRate = useCallback((value: number) => {
    updatePreference('updateRate', value);
    onChange?.({ updateRate: value });
  }, [updatePreference, onChange]);

  const toggleFollow = useCallback(() => {
    const newFollowingState = !preferences.isFollowing;
    updatePreference('isFollowing', newFollowingState);
    onChange?.({ isFollowing: newFollowingState });
  }, [preferences.isFollowing, updatePreference, onChange]);

  const togglePaths = useCallback(() => {
    const newPathsState = !preferences.showPaths;
    updatePreference('showPaths', newPathsState);
    onChange?.({ showPaths: newPathsState });
  }, [preferences.showPaths, updatePreference, onChange]);

  const updateOrbitalPathOrbits = useCallback((value: number) => {
    updatePreference('orbitalPathOrbits', value);
    onChange?.({ orbitalPathOrbits: value });
  }, [updatePreference, onChange]);

  const updateOrbitalPathResolution = useCallback((value: number) => {
    updatePreference('orbitalPathResolution', value);
    onChange?.({ orbitalPathResolution: value });
  }, [updatePreference, onChange]);

  const resetView = useCallback(() => {
    updatePreference('isFollowing', false);
    onChange?.({ isFollowing: false });
  }, [updatePreference, onChange]);

  const toggleSimulation = useCallback((isRunning: boolean) => {
    onChange?.({ isRunning });
  }, [onChange]);

  return {
    // Current values from preferences
    timeScale: preferences.timeScale,
    updateRate: preferences.updateRate,
    isFollowing: preferences.isFollowing,
    showPaths: preferences.showPaths,
    orbitalPathOrbits: preferences.orbitalPathOrbits,
    orbitalPathResolution: preferences.orbitalPathResolution,
    
    // Action handlers
    updateTimeScale,
    updateUpdateRate,
    toggleFollow,
    togglePaths,
    updateOrbitalPathOrbits,
    updateOrbitalPathResolution,
    resetView,
    toggleSimulation
  };
}; 