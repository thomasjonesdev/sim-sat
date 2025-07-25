import { useCallback } from 'react';
import type { EnhancedTLEItem } from '@sim-sat/shared';

interface UseTableActionsOptions {
  onToggleActive?: (id: string, active: boolean) => void;
  onSelectSatellite?: (satellite: EnhancedTLEItem) => void;
  onFollowSatellite?: (satelliteName: string) => void;
  onShowDetails?: (satellite: EnhancedTLEItem) => void;
}

interface UseTableActionsReturn {
  handleToggleActive: (id: string, active: boolean) => void;
  handleSelectSatellite: (satellite: EnhancedTLEItem) => void;
  handleFollowSatellite: (satelliteName: string) => void;
  handleShowDetails: (satellite: EnhancedTLEItem) => void;
  canFollow: (satelliteId: string, activeSatellites: Set<string>) => boolean;
  canSelect: (satellite: EnhancedTLEItem) => boolean;
  canShowDetails: (satellite: EnhancedTLEItem) => boolean;
}

export const useTableActions = (
  options: UseTableActionsOptions = {}
): UseTableActionsReturn => {
  const {
    onToggleActive,
    onSelectSatellite,
    onFollowSatellite,
    onShowDetails
  } = options;

  const handleToggleActive = useCallback((id: string, active: boolean) => {
    console.log(`Toggle ${id}: ${active}`);
    onToggleActive?.(id, active);
  }, [onToggleActive]);

  const handleSelectSatellite = useCallback((satellite: EnhancedTLEItem) => {
    console.log(`Select ${satellite.name}`);
    onSelectSatellite?.(satellite);
  }, [onSelectSatellite]);

  const handleFollowSatellite = useCallback((satelliteName: string) => {
    console.log(`Follow ${satelliteName}`);
    onFollowSatellite?.(satelliteName);
  }, [onFollowSatellite]);

  const handleShowDetails = useCallback((satellite: EnhancedTLEItem) => {
    console.log(`Show details for ${satellite.name}`);
    onShowDetails?.(satellite);
  }, [onShowDetails]);

  const canFollow = useCallback((satelliteId: string, activeSatellites: Set<string>): boolean => {
    return activeSatellites.has(satelliteId) && onFollowSatellite !== undefined;
  }, [onFollowSatellite]);

  // @ts-expect-error - mock data
  const canSelect = useCallback((satellite: EnhancedTLEItem): boolean => {
    return onSelectSatellite !== undefined;
  }, [onSelectSatellite]);
  // @ts-expect-error - mock data
  const canShowDetails = useCallback((satellite: EnhancedTLEItem): boolean => {
    return onShowDetails !== undefined;
  }, [onShowDetails]);

  return {
    handleToggleActive,
    handleSelectSatellite,
    handleFollowSatellite,
    handleShowDetails,
    canFollow,
    canSelect,
    canShowDetails
  };
}; 