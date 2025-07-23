import React, { createContext, useContext, ReactNode, useMemo, useCallback } from 'react';
import { useLocalStorage } from 'usehooks-ts';

// Define the shape of user preferences
interface UserPreferences {
  // Simulation Controls
  selectedSatellite: string | null;
  isFollowing: boolean;
  timeScale: number;
  updateRate: number;
  showPaths: boolean;
  orbitalPathOrbits: number;
  orbitalPathResolution: number;
  
  // UI State
  sidebarCollapsed: boolean;
  
  // View preferences
  lastViewPosition?: {
    lat: number;
    lng: number;
    altitude: number;
  };
}

// Default preferences
const DEFAULT_PREFERENCES: UserPreferences = {
  selectedSatellite: null,
  isFollowing: false,
  timeScale: 1,
  updateRate: 30,
  showPaths: false,
  orbitalPathOrbits: 1,
  orbitalPathResolution: 2,
  sidebarCollapsed: true,
};

// Context type
interface PreferencesContextType {
  preferences: UserPreferences;
  updatePreference: <K extends keyof UserPreferences>(
    key: K,
    value: UserPreferences[K]
  ) => void;
  updatePreferences: (updates: Partial<UserPreferences>) => void;
  resetPreferences: () => void;
}

// Create context
const PreferencesContext = createContext<PreferencesContextType | undefined>(undefined);

// Provider component
interface PreferencesProviderProps {
  children: ReactNode;
}

export const PreferencesProvider: React.FC<PreferencesProviderProps> = ({ children }) => {
  const [preferences, setPreferences] = useLocalStorage<UserPreferences>(
    'sim-sat-ui-preferences',
    DEFAULT_PREFERENCES
  );

  // Memoize the update functions to prevent re-renders
  const updatePreference = useCallback(<K extends keyof UserPreferences>(
    key: K,
    value: UserPreferences[K]
  ) => {
    console.log(`🔧 Updating preference ${String(key)}:`, value);
    setPreferences(prev => ({
      ...prev,
      [key]: value
    }));
  }, [setPreferences]);

  const updatePreferences = useCallback((updates: Partial<UserPreferences>) => {
    console.log('🔧 Updating multiple preferences:', updates);
    setPreferences(prev => ({
      ...prev,
      ...updates
    }));
  }, [setPreferences]);

  const resetPreferences = useCallback(() => {
    console.log('🔄 Resetting preferences to defaults');
    setPreferences(DEFAULT_PREFERENCES);
  }, [setPreferences]);

  // Memoize the entire context value to prevent unnecessary re-renders
  const value = useMemo<PreferencesContextType>(() => ({
    preferences,
    updatePreference,
    updatePreferences,
    resetPreferences,
  }), [preferences, updatePreference, updatePreferences, resetPreferences]);

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
};

// Custom hook to use preferences
export const usePreferences = (): PreferencesContextType => {
  const context = useContext(PreferencesContext);
  if (context === undefined) {
    throw new Error('usePreferences must be used within a PreferencesProvider');
  }
  return context;
};

// Selector hooks for specific preferences to prevent unnecessary re-renders
export const useSelectedSatellite = () => {
  const { preferences, updatePreference } = usePreferences();
  return [preferences.selectedSatellite, useCallback((value: string | null) => 
    updatePreference('selectedSatellite', value), [updatePreference])] as const;
};

export const useIsFollowing = () => {
  const { preferences, updatePreference } = usePreferences();
  return [preferences.isFollowing, useCallback((value: boolean) => 
    updatePreference('isFollowing', value), [updatePreference])] as const;
};

export const useShowPaths = () => {
  const { preferences, updatePreference } = usePreferences();
  return [preferences.showPaths, useCallback((value: boolean) => 
    updatePreference('showPaths', value), [updatePreference])] as const;
};

export const useTimeScale = () => {
  const { preferences, updatePreference } = usePreferences();
  return [preferences.timeScale, useCallback((value: number) => 
    updatePreference('timeScale', value), [updatePreference])] as const;
};

export const useUpdateRate = () => {
  const { preferences, updatePreference } = usePreferences();
  return [preferences.updateRate, useCallback((value: number) => 
    updatePreference('updateRate', value), [updatePreference])] as const;
};

export const useOrbitalPathOrbits = () => {
  const { preferences, updatePreference } = usePreferences();
  return [preferences.orbitalPathOrbits, useCallback((value: number) => 
    updatePreference('orbitalPathOrbits', value), [updatePreference])] as const;
};

export const useOrbitalPathResolution = () => {
  const { preferences, updatePreference } = usePreferences();
  return [preferences.orbitalPathResolution, useCallback((value: number) => 
    updatePreference('orbitalPathResolution', value), [updatePreference])] as const;
};

export const useSidebarCollapsed = () => {
  const { preferences, updatePreference } = usePreferences();
  return [preferences.sidebarCollapsed, useCallback((value: boolean) => 
    updatePreference('sidebarCollapsed', value), [updatePreference])] as const;
};

// Export types for external use
export type { UserPreferences }; 