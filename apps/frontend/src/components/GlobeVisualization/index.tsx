// Main Component
export { GlobeVisualization } from './GlobeVisualization';

// Custom Hooks
export { useGlobeShader } from './hooks/useGlobeShader';
export { useGlobeControls } from './hooks/useGlobeControls';
export { useFollowMode } from './hooks/useFollowMode';
export { useGlobeData } from './hooks/useGlobeData';
export { useSatelliteRenderer } from './components/SatelliteRenderer';

// Shader Definitions
export { dayNightShader } from './shaders/dayNightShader';

// Configuration and Utilities
export { 
  defaultGlobeConfig, 
  getGlobeDimensions, 
  mergeGlobeConfig 
} from './config/globeConfig';

// Types and Interfaces
export type { ProcessedSatellite, ProcessedPath } from './hooks/useGlobeData';
export type { GlobeConfiguration, GlobeCallbacks } from './config/globeConfig';
