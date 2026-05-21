/**
 * CesiumJS Globe Configuration
 * 
 * Replaces the previous globe.gl configuration with Cesium-native settings.
 * Cesium provides built-in support for day/night lighting, atmosphere,
 * and high-precision geospatial rendering.
 */

export interface CesiumConfiguration {
  // Globe rendering
  enableLighting: boolean;
  showGroundAtmosphere: boolean;
  showSkyAtmosphere: boolean;
  
  // Imagery
  dayTextureUrl: string;
  nightTextureUrl: string;
  
  // Camera defaults
  defaultCamera: {
    longitude: number;
    latitude: number;
    height: number;
  };
  
  // Satellite rendering
  selectedSatellitePixelSize: number;
  normalSatellitePixelSize: number;
  selectedOutlineWidth: number;
  
  // Orbital path rendering
  pathWidth: number;
  
  // Performance
  targetFrameRate: number;
  requestRenderMode: boolean;
  
  // Interaction
  enablePointerInteraction: boolean;
  
  // Cesium Ion access token (optional - empty string for no token)
  ionAccessToken: string;
}

export const defaultCesiumConfig: CesiumConfiguration = {
  // Globe rendering
  enableLighting: true,
  showGroundAtmosphere: true,
  showSkyAtmosphere: true,
  
  // Imagery - reuses the existing equirectangular textures
  dayTextureUrl: '/earth-day.jpg',
  nightTextureUrl: '/earth-night.jpg',
  
  // Camera defaults (centered over North America, full globe visible with room around it)
  defaultCamera: {
    longitude: -75.0,
    latitude: 30.0,
    height: 25_000_000, // 25,000 km — full globe visible with space around it
  },
  
  // Satellite rendering
  selectedSatellitePixelSize: 14,
  normalSatellitePixelSize: 7,
  selectedOutlineWidth: 2,
  
  // Orbital path rendering
  pathWidth: 1.5,
  
  // Performance
  targetFrameRate: 60,
  requestRenderMode: false, // Continuous rendering for smooth satellite updates
  
  // Interaction
  enablePointerInteraction: true,
  
  // Set via VITE_CESIUM_ION_TOKEN env variable, or leave empty for no Ion features
  ionAccessToken: '',
};

/** Earth radius in meters — used to convert globe-radius-unit altitudes to meters */
export const EARTH_RADIUS_METERS = 6_371_000;

/** Helper to merge custom config with defaults */
export const mergeCesiumConfig = (
  customConfig: Partial<CesiumConfiguration> = {}
): CesiumConfiguration => {
  return {
    ...defaultCesiumConfig,
    ...customConfig,
    defaultCamera: {
      ...defaultCesiumConfig.defaultCamera,
      ...customConfig.defaultCamera,
    },
  };
};
