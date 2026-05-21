/**
 * usePathEntities — Manages Cesium polyline entities for orbital paths.
 * 
 * Renders orbital paths as polylines on the Cesium viewer.
 * Uses a CustomDataSource for efficient batch management separate from satellites.
 */

import { useEffect, useRef } from 'react';
import * as Cesium from 'cesium';
import { EARTH_RADIUS_METERS, defaultCesiumConfig } from '../config/cesiumConfig';
import type { ProcessedPath } from './useGlobeData';

interface UsePathEntitiesOptions {
  pathWidth?: number;
  /** Opacity for the predicted-orbit overlay (0–1, default 0.7) */
  pathAlpha?: number;
}

export const usePathEntities = (
  viewer: Cesium.Viewer | null,
  paths: ProcessedPath[],
  options: UsePathEntitiesOptions = {}
): void => {
  const { pathWidth = defaultCesiumConfig.pathWidth, pathAlpha = 0.7 } = options;

  const dataSourceRef = useRef<Cesium.CustomDataSource | null>(null);

  // Initialize data source
  useEffect(() => {
    if (!viewer || viewer.isDestroyed()) return;

    const dataSource = new Cesium.CustomDataSource('orbitalPaths');
    viewer.dataSources.add(dataSource);
    dataSourceRef.current = dataSource;

    return () => {
      if (viewer && !viewer.isDestroyed() && dataSourceRef.current) {
        viewer.dataSources.remove(dataSourceRef.current, true);
      }
      dataSourceRef.current = null;
    };
  }, [viewer]);

  // Update orbital path entities when data changes
  useEffect(() => {
    const dataSource = dataSourceRef.current;
    if (!dataSource || !viewer || viewer.isDestroyed()) return;

    const entities = dataSource.entities;

    // Paths change infrequently (when new TLE data is loaded or path toggle changes),
    // so we can afford to rebuild them entirely
    entities.suspendEvents();
    entities.removeAll();

    for (const path of paths) {
      if (!path.coords || path.coords.length < 2) continue;

      // Split the path into segments at the antimeridian to avoid
      // polylines drawing across the entire globe
      const segments = splitPathAtAntimeridian(path.coords);

      for (let segIdx = 0; segIdx < segments.length; segIdx++) {
        const segment = segments[segIdx];
        if (segment.length < 2) continue;

        // Convert to a flat array for Cesium: [lng, lat, height, lng, lat, height, ...]
        const degreesAndHeights: number[] = [];
        for (const coord of segment) {
          degreesAndHeights.push(
            coord.lng,
            coord.lat,
            coord.alt * EARTH_RADIUS_METERS
          );
        }

        const positions = Cesium.Cartesian3.fromDegreesArrayHeights(degreesAndHeights);
        const pathColor = Cesium.Color.fromCssColorString(path.color).withAlpha(pathAlpha);

        entities.add({
          id: `path-${path.name}-${segIdx}`,
          name: `${path.name} orbit`,
          polyline: {
            positions,
            width: pathWidth,
            material: new Cesium.ColorMaterialProperty(pathColor),
            clampToGround: false,
          },
        });
      }
    }

    entities.resumeEvents();
  }, [viewer, paths, pathWidth, pathAlpha]);
};

/**
 * Split an orbital path at the antimeridian (±180° longitude) to prevent
 * polylines from drawing a line across the entire globe when a path
 * crosses from +179° to -179°.
 */
function splitPathAtAntimeridian(
  coords: Array<{ lat: number; lng: number; alt: number }>
): Array<Array<{ lat: number; lng: number; alt: number }>> {
  const segments: Array<Array<{ lat: number; lng: number; alt: number }>> = [];
  let currentSegment: Array<{ lat: number; lng: number; alt: number }> = [];

  for (let i = 0; i < coords.length; i++) {
    const coord = coords[i];
    currentSegment.push(coord);

    // Check if the next point crosses the antimeridian
    if (i < coords.length - 1) {
      const next = coords[i + 1];
      const lngDiff = Math.abs(next.lng - coord.lng);

      // If longitude jumps by more than 180°, it's crossing the antimeridian
      if (lngDiff > 180) {
        segments.push(currentSegment);
        currentSegment = [];
      }
    }
  }

  if (currentSegment.length > 0) {
    segments.push(currentSegment);
  }

  return segments;
}
