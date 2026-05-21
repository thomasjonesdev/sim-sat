// Main Component
export { GlobeVisualization } from './GlobeVisualization';

// Custom Hooks
export { useCesiumViewer } from './hooks/useCesiumViewer';
export { useSatelliteEntities } from './hooks/useSatelliteEntities';
export { usePathEntities } from './hooks/usePathEntities';
export { useTrailEntities } from './hooks/useTrailEntities';
export { useFollowMode } from './hooks/useFollowMode';
export { useGlobeData } from './hooks/useGlobeData';

// Configuration and Utilities
export {
  defaultCesiumConfig,
  mergeCesiumConfig,
  EARTH_RADIUS_METERS,
} from './config/cesiumConfig';

// Types and Interfaces
export type { ProcessedSatellite, ProcessedPath } from './hooks/useGlobeData';
export type { CesiumConfiguration } from './config/cesiumConfig';
