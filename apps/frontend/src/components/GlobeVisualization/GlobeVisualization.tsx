/**
 * GlobeVisualization — CesiumJS-based 3D globe with satellite visualization.
 * 
 * Provides:
 *  - Day/night cycle with automatic sun-based lighting
 *  - Satellite point entities with selection highlighting
 *  - Real-time growing orbital trails (useTrailEntities)
 *  - Predicted orbit paths as a faded overlay (usePathEntities)
 *  - Smooth camera follow mode (manual lerp, globe stays centred)
 *  - Atmosphere rendering
 */

import React, { useRef } from 'react';
import type { SatelliteData, SimulationConfig, OrbitalPath, SunPosition } from '@sim-sat/shared';
import { useIsFollowing, useShowPaths } from '../../contexts/PreferencesContext';

// Cesium CSS — required for the viewer widget styling
import 'cesium/Build/Cesium/Widgets/widgets.css';

// Custom hooks
import { useCesiumViewer } from './hooks/useCesiumViewer';
import { useSatelliteEntities } from './hooks/useSatelliteEntities';
import { usePathEntities } from './hooks/usePathEntities';
import { useTrailEntities } from './hooks/useTrailEntities';
import { useFollowMode } from './hooks/useFollowMode';
import { useGlobeData } from './hooks/useGlobeData';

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
  sunPosition: _sunPosition, // Cesium handles sun position via its clock
}) => {
  const [isFollowing] = useIsFollowing();
  const [showPaths] = useShowPaths();
  const containerRef = useRef<HTMLDivElement>(null);

  // Initialize the Cesium viewer (returns state — triggers re-render when ready)
  const viewer = useCesiumViewer(containerRef);

  // Process data for rendering
  const { satelliteObjects, pathData } = useGlobeData(
    satellites,
    orbitalPaths,
    selectedSatellite,
    showPaths
  );

  // Manage satellite entities
  useSatelliteEntities(viewer, satelliteObjects);

  // Real-time growing orbital trails — the main visible lines
  useTrailEntities(viewer, satelliteObjects, showPaths, {
    sampleInterval: 500,   // record a point every 500 ms
    maxPoints: 6_000,      // ~50 min of trail at 500 ms sampling
    trailAlpha: 0.8,
  });

  // Backend-predicted orbit as a dimmed overlay (shows where the satellite will go)
  usePathEntities(viewer, pathData, { pathAlpha: 0.25 });

  // Handle camera follow mode (smooth manual follow, no trackedEntity)
  useFollowMode(
    isFollowing,
    selectedSatellite,
    viewer,
    {
      followHeight: 25_000_000,
      lerpFactor: 0.05,
    }
  );

  return (
    <div
      ref={containerRef}
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        overflow: 'hidden',
      }}
    />
  );
};

// Memoize component to prevent unnecessary re-renders
export const GlobeVisualization = React.memo(GlobeVisualizationComponent);
