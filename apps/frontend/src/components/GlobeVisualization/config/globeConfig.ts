export interface GlobeConfiguration {
  // Visual settings
  atmosphereColor: string;
  atmosphereAltitude: number;
  backgroundImageUrl: string;
  globeOffset: [number, number];
  
  // Path rendering
  pathStroke: number;
  pathResolution: number;
  pathDashAnimateTime: number;
  pathTransitionDuration: number;
  
  // Performance settings
  rendererConfig: {
    antialias: boolean;
    alpha: boolean;
    powerPreference: "high-performance" | "low-power" | "default";
  };
  
  // Interaction settings
  enablePointerInteraction: boolean;
  waitForGlobeReady: boolean;
}

export const defaultGlobeConfig: GlobeConfiguration = {
  // Visual settings
  atmosphereColor: "#4a9eff",
  atmosphereAltitude: 0.15,
  backgroundImageUrl: "/night-sky.png",
  globeOffset: [-300, 0], // Offset globe to the left to center it in the available space
  
  // Path rendering
  pathStroke: 1,
  pathResolution: 3, // Higher resolution for smoother paths
  pathDashAnimateTime: 0,
  pathTransitionDuration: 0, // Disable path drawing animation
  
  // Performance settings
  rendererConfig: {
    antialias: true,
    alpha: true,
    powerPreference: "high-performance"
  },
  
  // Interaction settings
  enablePointerInteraction: true,
  waitForGlobeReady: false
};

export interface GlobeCallbacks {
  onZoom?: (coords: { lng: number; lat: number }) => void;
  onGlobeReady?: () => void;
}

// Helper function to get responsive globe dimensions
export const getGlobeDimensions = () => ({
  width: window.innerWidth,
  height: window.innerHeight
});

// Helper function to merge custom config with defaults
export const mergeGlobeConfig = (customConfig: Partial<GlobeConfiguration> = {}): GlobeConfiguration => {
  return {
    ...defaultGlobeConfig,
    ...customConfig,
    rendererConfig: {
      ...defaultGlobeConfig.rendererConfig,
      ...customConfig.rendererConfig
    }
  };
}; 