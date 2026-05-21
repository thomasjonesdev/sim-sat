/**
 * useSatelliteEntities — Manages Cesium entities for satellite points.
 * 
 * Creates, updates, and removes satellite point entities on the Cesium viewer.
 * Supports:
 *  - Color-coded satellite markers
 *  - Highlighted selected satellite with larger size, outline, and label
 *  - Active/inactive opacity
 *  - Efficient incremental entity updates (no full clear/rebuild per frame)
 */

import { useEffect, useRef, useCallback } from 'react';
import * as Cesium from 'cesium';
import { EARTH_RADIUS_METERS, defaultCesiumConfig } from '../config/cesiumConfig';
import type { ProcessedSatellite } from './useGlobeData';

interface UseSatelliteEntitiesOptions {
  selectedPixelSize?: number;
  normalPixelSize?: number;
  selectedOutlineWidth?: number;
}

interface UseSatelliteEntitiesReturn {
  /** Get the Cesium entity for a satellite by name (for follow mode) */
  getEntityByName: (name: string) => Cesium.Entity | undefined;
}

export const useSatelliteEntities = (
  viewer: Cesium.Viewer | null,
  satellites: ProcessedSatellite[],
  options: UseSatelliteEntitiesOptions = {}
): UseSatelliteEntitiesReturn => {
  const {
    selectedPixelSize = defaultCesiumConfig.selectedSatellitePixelSize,
    normalPixelSize = defaultCesiumConfig.normalSatellitePixelSize,
    selectedOutlineWidth = defaultCesiumConfig.selectedOutlineWidth,
  } = options;

  const dataSourceRef = useRef<Cesium.CustomDataSource | null>(null);
  const entityMapRef = useRef<Map<string, Cesium.Entity>>(new Map());

  // Initialize data source
  useEffect(() => {
    if (!viewer || viewer.isDestroyed()) return;

    const dataSource = new Cesium.CustomDataSource('satellites');
    viewer.dataSources.add(dataSource);
    dataSourceRef.current = dataSource;

    return () => {
      if (viewer && !viewer.isDestroyed() && dataSourceRef.current) {
        viewer.dataSources.remove(dataSourceRef.current, true);
      }
      dataSourceRef.current = null;
      entityMapRef.current.clear();
    };
  }, [viewer]);

  // Update satellite entities when data changes
  useEffect(() => {
    const dataSource = dataSourceRef.current;
    if (!dataSource || !viewer || viewer.isDestroyed()) return;

    const entities = dataSource.entities;
    const existingMap = entityMapRef.current;
    const currentNames = new Set<string>();

    // Suspend events to batch updates
    entities.suspendEvents();

    for (const sat of satellites) {
      currentNames.add(sat.name);

      const altitudeMeters = sat.alt * EARTH_RADIUS_METERS;
      const position = Cesium.Cartesian3.fromDegrees(sat.lng, sat.lat, altitudeMeters);
      const isSelected = sat.isSelected;
      const satColor = Cesium.Color.fromCssColorString(sat.color);

      const existing = existingMap.get(sat.name);

      if (existing) {
        // --- Update existing entity ---
        existing.position = new Cesium.ConstantPositionProperty(position);

        const point = existing.point;
        if (point) {
          point.pixelSize = new Cesium.ConstantProperty(
            isSelected ? selectedPixelSize : normalPixelSize
          );
          point.color = new Cesium.ConstantProperty(
            sat.active
              ? satColor
              : satColor.withAlpha(0.5)
          );
          point.outlineColor = new Cesium.ConstantProperty(
            isSelected ? Cesium.Color.WHITE : Cesium.Color.TRANSPARENT
          );
          point.outlineWidth = new Cesium.ConstantProperty(
            isSelected ? selectedOutlineWidth : 0
          );
        }

        // Show/hide label based on selection
        const label = existing.label;
        if (label) {
          label.show = new Cesium.ConstantProperty(isSelected);
        }
      } else {
        // --- Create new entity ---
        const entity = entities.add({
          id: `sat-${sat.name}`,
          name: sat.name,
          position,
          point: {
            pixelSize: isSelected ? selectedPixelSize : normalPixelSize,
            color: sat.active
              ? satColor
              : satColor.withAlpha(0.5),
            outlineColor: isSelected ? Cesium.Color.WHITE : Cesium.Color.TRANSPARENT,
            outlineWidth: isSelected ? selectedOutlineWidth : 0,
            disableDepthTestDistance: Number.POSITIVE_INFINITY, // Always render on top
            scaleByDistance: new Cesium.NearFarScalar(1e3, 1.5, 1e8, 0.6),
          },
          label: {
            text: sat.name,
            font: '12px monospace',
            fillColor: Cesium.Color.WHITE,
            outlineColor: Cesium.Color.BLACK,
            outlineWidth: 2,
            style: Cesium.LabelStyle.FILL_AND_OUTLINE,
            verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
            pixelOffset: new Cesium.Cartesian2(0, -18),
            disableDepthTestDistance: Number.POSITIVE_INFINITY,
            show: isSelected,
            scaleByDistance: new Cesium.NearFarScalar(1e3, 1.0, 1e8, 0.4),
          },
        });
        existingMap.set(sat.name, entity);
      }
    }

    // Remove entities for satellites no longer in the data
    for (const [name, entity] of existingMap) {
      if (!currentNames.has(name)) {
        entities.remove(entity);
        existingMap.delete(name);
      }
    }

    entities.resumeEvents();
  }, [viewer, satellites, selectedPixelSize, normalPixelSize, selectedOutlineWidth]);

  const getEntityByName = useCallback((name: string): Cesium.Entity | undefined => {
    return entityMapRef.current.get(name);
  }, []);

  return { getEntityByName };
};
