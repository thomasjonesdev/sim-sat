/**
 * useFollowMode — Smoothly tracks the selected satellite with the camera.
 *
 * Instead of Cesium's `trackedEntity` (which zooms into the entity and
 * puts Earth at the edge of the viewport), this hook manually lerps the
 * camera lat/lng/height toward the satellite's ground-track position on
 * every preRender frame.  The result is a smooth globe-centred follow
 * that preserves the user's zoom level and viewing angle.
 *
 * Supports:
 *  - Smooth position interpolation (lerp)
 *  - Antimeridian crossing (no snap to the wrong side of the globe)
 *  - User interaction override (pauses follow while user drags/zooms)
 *  - Automatic resume after 2 s of inactivity
 */

import { useEffect, useRef } from 'react';
import * as Cesium from 'cesium';
import type { SatelliteData } from '@sim-sat/shared';

interface UseFollowModeOptions {
  /** Camera height when following a satellite (meters from Earth surface).
   *  Only used as the *initial* fly-to height; once the user zooms in/out
   *  the hook preserves whatever height the camera is currently at. */
  followHeight?: number;
  /** Interpolation factor per frame (0–1). Lower = smoother / slower. */
  lerpFactor?: number;
}

interface UseFollowModeReturn {
  /** Whether the camera is currently being interacted with by the user */
  isUserInteracting: boolean;
}

export const useFollowMode = (
  isFollowing: boolean,
  selectedSatellite: SatelliteData | null,
  viewer: Cesium.Viewer | null,
  options: UseFollowModeOptions = {}
): UseFollowModeReturn => {
  const {
    followHeight = 25_000_000,
    lerpFactor = 0.05,
  } = options;

  // --- stable refs so the preRender callback never goes stale ---
  const isFollowingRef = useRef(isFollowing);
  isFollowingRef.current = isFollowing;

  const selectedSatRef = useRef(selectedSatellite);
  selectedSatRef.current = selectedSatellite;

  const followHeightRef = useRef(followHeight);
  followHeightRef.current = followHeight;

  const lerpFactorRef = useRef(lerpFactor);
  lerpFactorRef.current = lerpFactor;

  const isUserInteractingRef = useRef(false);
  const interactionTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Whether we've done the initial fly-to for this follow session
  const hasFlewToRef = useRef(false);
  // Track the previously-followed satellite name to detect selection changes
  const prevFollowedNameRef = useRef<string | null>(null);

  // Reset the "flown-to" flag when follow is toggled off,
  // or when the selected satellite changes.
  useEffect(() => {
    if (!isFollowing) {
      hasFlewToRef.current = false;
      prevFollowedNameRef.current = null;
    } else if (selectedSatellite && selectedSatellite.name !== prevFollowedNameRef.current) {
      hasFlewToRef.current = false;
    }
  }, [isFollowing, selectedSatellite]);

  // ---------------------------------------------------------------
  // Detect user camera interaction
  // ---------------------------------------------------------------
  useEffect(() => {
    if (!viewer || viewer.isDestroyed()) return;

    const canvas = viewer.canvas;

    const onStart = () => {
      isUserInteractingRef.current = true;
      if (interactionTimeoutRef.current) {
        clearTimeout(interactionTimeoutRef.current);
      }
    };

    const onEnd = () => {
      interactionTimeoutRef.current = setTimeout(() => {
        isUserInteractingRef.current = false;
      }, 2_000); // resume following after 2 s of inactivity
    };

    const onWheel = () => {
      onStart();
      onEnd(); // wheel is instantaneous, start the resume timer immediately
    };

    canvas.addEventListener('pointerdown', onStart);
    canvas.addEventListener('pointerup', onEnd);
    canvas.addEventListener('wheel', onWheel);

    return () => {
      canvas.removeEventListener('pointerdown', onStart);
      canvas.removeEventListener('pointerup', onEnd);
      canvas.removeEventListener('wheel', onWheel);
      if (interactionTimeoutRef.current) {
        clearTimeout(interactionTimeoutRef.current);
      }
    };
  }, [viewer]);

  // ---------------------------------------------------------------
  // Smooth camera follow via preRender
  // ---------------------------------------------------------------
  useEffect(() => {
    if (!viewer || viewer.isDestroyed()) return;

    const onPreRender = () => {
      if (!isFollowingRef.current) return;
      if (isUserInteractingRef.current) return;

      const sat = selectedSatRef.current;
      if (!sat?.position) return;

      const targetLngRad = Cesium.Math.toRadians(sat.position.lng);
      const targetLatRad = Cesium.Math.toRadians(sat.position.lat);
      const factor = lerpFactorRef.current;

      // --- Initial fly-to (once per follow session / satellite change) ---
      if (!hasFlewToRef.current) {
        hasFlewToRef.current = true;
        prevFollowedNameRef.current = sat.name;

        viewer.camera.flyTo({
          destination: Cesium.Cartesian3.fromDegrees(
            sat.position.lng,
            sat.position.lat,
            followHeightRef.current
          ),
          orientation: {
            heading: 0,
            pitch: Cesium.Math.toRadians(-90),
            roll: 0,
          },
          duration: 1.5,
        });
        return; // Let the flyTo animation play out
      }

      // --- Per-frame lerp ---
      const current = viewer.camera.positionCartographic;

      // Handle antimeridian: pick the shorter arc
      let lngDiff = targetLngRad - current.longitude;
      if (lngDiff > Math.PI) lngDiff -= 2 * Math.PI;
      if (lngDiff < -Math.PI) lngDiff += 2 * Math.PI;

      const newLng = current.longitude + lngDiff * factor;
      const newLat = current.latitude + (targetLatRad - current.latitude) * factor;
      // Preserve the user's current zoom height — only lerp lat/lng
      const currentHeight = current.height;

      viewer.camera.setView({
        destination: Cesium.Cartesian3.fromRadians(newLng, newLat, currentHeight),
        orientation: {
          heading: viewer.camera.heading,
          pitch: viewer.camera.pitch,
          roll: 0,
        },
      });
    };

    viewer.scene.preRender.addEventListener(onPreRender);

    return () => {
      if (!viewer.isDestroyed()) {
        viewer.scene.preRender.removeEventListener(onPreRender);
      }
    };
  }, [viewer]); // Only re-subscribe when the viewer changes; everything else is in refs

  return {
    isUserInteracting: isUserInteractingRef.current,
  };
};
