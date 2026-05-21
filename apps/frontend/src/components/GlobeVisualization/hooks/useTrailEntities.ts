/**
 * useTrailEntities — Continuously draws satellite orbital trails in real-time.
 *
 * Unlike the backend-calculated orbital paths (which represent a full predicted
 * orbit and appear visually static because the orbit geometry doesn't change),
 * this hook records each satellite's position on every telemetry update and
 * renders a continuously growing polyline behind each satellite.
 *
 * Key design choices:
 *  - Uses `CallbackProperty` so Cesium re-reads the growing position buffer
 *    each frame without us having to recreate entity objects.
 *  - New points are only recorded every `sampleInterval` ms (real-time) to
 *    keep the buffer size manageable at any time-scale.
 *  - Polylines are split at the antimeridian (±180° longitude) to avoid
 *    lines cutting through the globe.
 *  - Oldest points are trimmed once `maxPoints` is exceeded.
 */

import { useEffect, useRef } from 'react';
import * as Cesium from 'cesium';
import { EARTH_RADIUS_METERS, defaultCesiumConfig } from '../config/cesiumConfig';
import type { ProcessedSatellite } from './useGlobeData';

// ─── Types ───────────────────────────────────────────────────────────

interface TrailSegment {
  /** Pre-computed Cartesian3 positions for this segment */
  positions: Cesium.Cartesian3[];
  /** Cesium entity ID for this segment's polyline */
  entityId: string;
}

interface SatelliteTrail {
  /** All recorded coordinates (for antimeridian re-splitting on trim) */
  coords: Array<{ lng: number; lat: number; alt: number }>;
  /** Polyline segments (split at antimeridian) */
  segments: TrailSegment[];
  /** Real-time timestamp of last recorded point */
  lastRecordTime: number;
  /** Color CSS string */
  color: string;
}

interface UseTrailEntitiesOptions {
  /** Minimum real-time ms between recorded points (default 500) */
  sampleInterval?: number;
  /** Maximum total trail points per satellite (default 6000) */
  maxPoints?: number;
  /** Trail line width in pixels */
  trailWidth?: number;
  /** Trail opacity 0–1 */
  trailAlpha?: number;
}

// ─── Hook ────────────────────────────────────────────────────────────

export const useTrailEntities = (
  viewer: Cesium.Viewer | null,
  satellites: ProcessedSatellite[],
  showTrails: boolean,
  options: UseTrailEntitiesOptions = {}
): void => {
  const {
    sampleInterval = 500,
    maxPoints = 6_000,
    trailWidth = defaultCesiumConfig.pathWidth,
    trailAlpha = 0.8,
  } = options;

  const dataSourceRef = useRef<Cesium.CustomDataSource | null>(null);
  const trailsRef = useRef<Map<string, SatelliteTrail>>(new Map());

  // Stable refs so the CallbackProperty closures never go stale
  const trailsMapRef = trailsRef;

  // ── Initialise data source ───────────────────────────────────────
  useEffect(() => {
    if (!viewer || viewer.isDestroyed()) return;

    const ds = new Cesium.CustomDataSource('satelliteTrails');
    viewer.dataSources.add(ds);
    dataSourceRef.current = ds;

    return () => {
      if (viewer && !viewer.isDestroyed() && dataSourceRef.current) {
        viewer.dataSources.remove(dataSourceRef.current, true);
      }
      dataSourceRef.current = null;
      trailsRef.current.clear();
    };
  }, [viewer]);

  // ── Record positions & manage trail entities ─────────────────────
  useEffect(() => {
    const ds = dataSourceRef.current;
    if (!ds || !viewer || viewer.isDestroyed()) return;

    // If trails hidden → clear everything
    if (!showTrails) {
      ds.entities.removeAll();
      trailsRef.current.clear();
      return;
    }

    const now = performance.now();
    const entities = ds.entities;
    const activeSatNames = new Set(satellites.map((s) => s.name));

    // Remove trails for satellites that are no longer present
    for (const [name, trail] of trailsRef.current) {
      if (!activeSatNames.has(name)) {
        for (const seg of trail.segments) {
          const ent = entities.getById(seg.entityId);
          if (ent) entities.remove(ent);
        }
        trailsRef.current.delete(name);
      }
    }

    // Update each satellite
    for (const sat of satellites) {
      let trail = trailsRef.current.get(sat.name);

      // First time seeing this satellite — create trail
      if (!trail) {
        trail = {
          coords: [],
          segments: [],
          lastRecordTime: 0,
          color: sat.color,
        };
        trailsRef.current.set(sat.name, trail);
      }

      // Rate-limit recording
      if (now - trail.lastRecordTime < sampleInterval) continue;
      trail.lastRecordTime = now;

      // Skip duplicate positions (satellite hasn't moved)
      const prev = trail.coords[trail.coords.length - 1];
      if (prev && prev.lng === sat.lng && prev.lat === sat.lat && prev.alt === sat.alt) {
        continue;
      }

      const newCoord = { lng: sat.lng, lat: sat.lat, alt: sat.alt };

      // Detect antimeridian crossing
      const crossesAntimeridian =
        prev != null && Math.abs(newCoord.lng - prev.lng) > 180;

      trail.coords.push(newCoord);

      // ── Trim oldest points if over budget ──
      if (trail.coords.length > maxPoints) {
        // Remove oldest 10 % in one go to avoid trimming every single frame
        const trimCount = Math.ceil(maxPoints * 0.1);
        trail.coords.splice(0, trimCount);
        rebuildTrailSegments(trail, entities, trailsMapRef.current, sat, trailWidth, trailAlpha);
        continue; // segments rebuilt, skip the incremental path below
      }

      // ── Incremental update ──

      if (crossesAntimeridian || trail.segments.length === 0) {
        // Start a brand-new segment
        const segIdx = trail.segments.length;
        const segId = `trail-${sat.name}-seg-${segIdx}-${Date.now()}`;
        const positions: Cesium.Cartesian3[] = [];

        // Convert to Cartesian and push
        positions.push(
          Cesium.Cartesian3.fromDegrees(
            newCoord.lng,
            newCoord.lat,
            newCoord.alt * EARTH_RADIUS_METERS
          )
        );

        const segData: TrailSegment = { positions, entityId: segId };
        trail.segments.push(segData);

        // Create entity with CallbackProperty that reads from this buffer
        const segRef = segData; // stable closure ref
        entities.add({
          id: segId,
          polyline: {
            positions: new Cesium.CallbackProperty(() => segRef.positions, false),
            width: trailWidth,
            material: new Cesium.ColorMaterialProperty(
              Cesium.Color.fromCssColorString(sat.color).withAlpha(trailAlpha)
            ),
            clampToGround: false,
          },
        });
      } else {
        // Append to current segment — the CallbackProperty will pick it up
        const currentSeg = trail.segments[trail.segments.length - 1];
        currentSeg.positions.push(
          Cesium.Cartesian3.fromDegrees(
            newCoord.lng,
            newCoord.lat,
            newCoord.alt * EARTH_RADIUS_METERS
          )
        );
      }
    }
  }, [viewer, satellites, showTrails, sampleInterval, maxPoints, trailWidth, trailAlpha]);
};

// ─── Helpers ─────────────────────────────────────────────────────────

/**
 * Completely rebuild the segment arrays and Cesium entities for a trail
 * after its coordinate buffer has been trimmed.
 */
function rebuildTrailSegments(
  trail: SatelliteTrail,
  entities: Cesium.EntityCollection,
  _trailsMap: Map<string, SatelliteTrail>,
  sat: ProcessedSatellite,
  trailWidth: number,
  trailAlpha: number
): void {
  // Remove old entities
  for (const seg of trail.segments) {
    const ent = entities.getById(seg.entityId);
    if (ent) entities.remove(ent);
  }

  // Rebuild segments from coords
  const newSegments: TrailSegment[] = [];
  let currentPositions: Cesium.Cartesian3[] = [];

  for (let i = 0; i < trail.coords.length; i++) {
    const coord = trail.coords[i];

    // Detect antimeridian crossing
    if (i > 0) {
      const prevCoord = trail.coords[i - 1];
      if (Math.abs(coord.lng - prevCoord.lng) > 180) {
        // Finish current segment if it has points
        if (currentPositions.length > 0) {
          newSegments.push({
            positions: currentPositions,
            entityId: '', // assigned below
          });
        }
        currentPositions = [];
      }
    }

    currentPositions.push(
      Cesium.Cartesian3.fromDegrees(
        coord.lng,
        coord.lat,
        coord.alt * EARTH_RADIUS_METERS
      )
    );
  }

  // Push final segment
  if (currentPositions.length > 0) {
    newSegments.push({
      positions: currentPositions,
      entityId: '',
    });
  }

  // Create new entities
  const color = Cesium.Color.fromCssColorString(sat.color).withAlpha(trailAlpha);

  for (let i = 0; i < newSegments.length; i++) {
    const seg = newSegments[i];
    const segId = `trail-${sat.name}-seg-${i}-${Date.now()}`;
    seg.entityId = segId;

    const segRef = seg;
    entities.add({
      id: segId,
      polyline: {
        positions: new Cesium.CallbackProperty(() => segRef.positions, false),
        width: trailWidth,
        material: new Cesium.ColorMaterialProperty(color),
        clampToGround: false,
      },
    });
  }

  trail.segments = newSegments;
}
