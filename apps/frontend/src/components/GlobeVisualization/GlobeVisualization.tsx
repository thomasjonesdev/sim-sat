import React, { useRef } from 'react';
import Globe, { GlobeMethods } from 'react-globe.gl';
import type { SatelliteData, SimulationConfig, OrbitalPath, SunPosition } from '@sim-sat/shared';
import { useIsFollowing, useShowPaths } from '../../contexts/PreferencesContext';

// Custom hooks
import { useGlobeShader } from './hooks/useGlobeShader';
import { useGlobeControls } from './hooks/useGlobeControls';
import { useFollowMode } from './hooks/useFollowMode';
import { useGlobeData } from './hooks/useGlobeData';
import { useSatelliteRenderer } from './components/SatelliteRenderer';

// Configuration
import { defaultGlobeConfig, getGlobeDimensions } from './config/globeConfig';

interface GlobeVisualizationProps {
  satellites: SatelliteData[];
  orbitalPaths: OrbitalPath[];
  config: SimulationConfig;
  selectedSatellite: SatelliteData | null;
  sunPosition: SunPosition | null;
}

const GlobeVisualizationComponent: React.FC<GlobeVisualizationProps> = ({
  satellites,
  orbitalPaths,
  selectedSatellite,
  sunPosition
}) => {
  const [isFollowing] = useIsFollowing();
  const [showPaths] = useShowPaths();
  const globeRef = useRef<GlobeMethods | undefined>(undefined);

  // Custom hooks for different concerns
  const { globeMaterial, isShaderReady, updateGlobeRotation } = useGlobeShader(sunPosition);
  
  const { isGlobeReady, isUserInteracting, initializeControls } = useGlobeControls({
    userInteractionTimeoutMs: 3000,
    enableDamping: true,
    dampingFactor: 0.05,
    autoRotate: false
  });

  const { satelliteObjects, pathData } = useGlobeData(
    satellites,
    orbitalPaths,
    selectedSatellite,
    showPaths
  );

  const { renderSatellite } = useSatelliteRenderer({
    selectedSatelliteSize: 2.5,
    normalSatelliteSize: 1.2,
    glowSize: 4.0,
    animationThrottleFps: 30
  });

  useFollowMode(
    isFollowing,
    selectedSatellite,
    isUserInteracting,
    isGlobeReady,
    globeRef,
    {
      lerpFactor: 0.02,
      minAltitude: 2.5,
      altitudeMultiplier: 1.5
    }
  );

  // Initialize controls when globe is ready
  React.useEffect(() => {
    if (globeRef.current && !isGlobeReady) {
      initializeControls(globeRef);
    }
  }, [initializeControls, isGlobeReady]);

  // Handle globe ready callback
  const handleGlobeReady = React.useCallback(() => {
    if (!isGlobeReady) {
      setTimeout(() => {
        const controls = globeRef.current?.controls();
        if (controls && !isGlobeReady) {
          initializeControls(globeRef);
          
          // Force initial globe rotation update
          setTimeout(() => {
            const initialPov = globeRef.current?.pointOfView();
            if (initialPov) {
              updateGlobeRotation({ lng: initialPov.lng || 0, lat: initialPov.lat || 0 });
            }
          }, 500);
        }
      }, 100);
    }
  }, [isGlobeReady, initializeControls, updateGlobeRotation]);

  const dimensions = getGlobeDimensions();

  return (
    <Globe
      ref={globeRef}
      width={dimensions.width}
      height={dimensions.height}
      backgroundImageUrl={defaultGlobeConfig.backgroundImageUrl}
      globeOffset={defaultGlobeConfig.globeOffset}
      
      // Use the custom day/night shader material
      {...(globeMaterial && { globeMaterial })}
      
      waitForGlobeReady={defaultGlobeConfig.waitForGlobeReady}
      
      atmosphereColor={defaultGlobeConfig.atmosphereColor}
      atmosphereAltitude={defaultGlobeConfig.atmosphereAltitude}
      
      // Update globe rotation in shader on zoom/pan and other interactions
      onZoom={updateGlobeRotation}
      
      // Enable interactions
      enablePointerInteraction={defaultGlobeConfig.enablePointerInteraction}
      
      // Satellite objects
      objectsData={satelliteObjects}
      objectLat="lat"
      objectLng="lng"
      objectAltitude="alt"
      objectThreeObject={renderSatellite}
      
      // Static orbital paths calculated from TLE data
      pathsData={pathData}
      pathPoints={(d: any) => d.coords}
      pathPointLat={coord => coord.lat}
      pathPointLng={coord => coord.lng}
      pathPointAlt={coord => coord.alt}
      pathColor={(d: any) => d.color}
      pathStroke={defaultGlobeConfig.pathStroke}
      pathResolution={defaultGlobeConfig.pathResolution}
      pathDashAnimateTime={defaultGlobeConfig.pathDashAnimateTime}
      pathTransitionDuration={defaultGlobeConfig.pathTransitionDuration}
      
      // Performance optimizations
      rendererConfig={defaultGlobeConfig.rendererConfig}
      
      // Callback when globe is ready
      onGlobeReady={handleGlobeReady}
    />
  );
};

// Memoize component to prevent unnecessary re-renders
export const GlobeVisualization = React.memo(GlobeVisualizationComponent); 