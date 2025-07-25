// Main Component
export { SatelliteSelector } from './SatelliteSelector';

// Custom Hooks
export { useSatelliteStatus } from './hooks/useSatelliteStatus';
export { useSatelliteList } from './hooks/useSatelliteList';
export { useSatelliteActions } from './hooks/useSatelliteActions';

// Building Block Components
export { SatelliteItem } from './components/SatelliteItem';
export { SatellitePopover } from './components/SatellitePopover';
export { SatelliteTrigger } from './components/SatelliteTrigger';

// Configuration and Constants
export {
  satelliteDisplayConfig,
  satelliteStatusColors,
  satelliteSortConfig,
  satelliteIcons,
  satelliteStyles,
  formatAltitude,
  getStatusTooltip
} from './config/satelliteConfig';

// Types and Interfaces
export type { SatelliteStatusInfo } from './hooks/useSatelliteStatus';
export type { ProcessedSatelliteItem } from './hooks/useSatelliteList';
export type {
  SatelliteDisplayConfig,
  SatelliteStatusConfig,
  SatelliteSortConfig
} from './config/satelliteConfig';
