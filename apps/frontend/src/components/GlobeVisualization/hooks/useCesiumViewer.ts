/**
 * useCesiumViewer — Initializes and manages a Cesium.Viewer instance.
 * 
 * Handles:
 *  - Creating the Cesium Viewer with appropriate settings
 *  - Day/night imagery layers using the existing earth textures
 *  - Globe lighting and atmosphere
 *  - Cleanup on unmount (including React StrictMode double-mount)
 * 
 * Returns the viewer as React state so that downstream hooks
 * (satellite entities, path entities, follow mode) automatically
 * re-fire when the viewer becomes available.
 */

import { useEffect, useRef, useState } from 'react';
import * as Cesium from 'cesium';
import { defaultCesiumConfig, type CesiumConfiguration } from '../config/cesiumConfig';

export const useCesiumViewer = (
  containerRef: React.RefObject<HTMLDivElement | null>,
  config: CesiumConfiguration = defaultCesiumConfig
): Cesium.Viewer | null => {
  const [viewer, setViewer] = useState<Cesium.Viewer | null>(null);
  // Guard against StrictMode double-init
  const initRef = useRef(false);

  useEffect(() => {
    if (!containerRef.current || initRef.current) return;
    initRef.current = true;

    // Set Ion access token if provided
    const token = config.ionAccessToken || import.meta.env.VITE_CESIUM_ION_TOKEN;
    if (token) {
      Cesium.Ion.defaultAccessToken = token;
    }

    // Create a hidden div for credits so they don't take up space
    const creditContainer = document.createElement('div');
    creditContainer.style.display = 'none';

    const v = new Cesium.Viewer(containerRef.current, {
      // Disable all default UI widgets — we have our own UI
      animation: false,
      baseLayerPicker: false,
      fullscreenButton: false,
      geocoder: false,
      homeButton: false,
      infoBox: false,
      sceneModePicker: false,
      selectionIndicator: false,
      timeline: false,
      navigationHelpButton: false,
      navigationInstructionsInitiallyVisible: false,

      // We provide our own imagery layers below
      baseLayer: false,

      // Performance
      targetFrameRate: config.targetFrameRate,
      requestRenderMode: config.requestRenderMode,

      // Use smooth rendering
      msaaSamples: 4,

      // Suppress the default credit display
      creditContainer,
    });

    // --- Configure globe ---
    const globe = v.scene.globe;
    globe.enableLighting = config.enableLighting;
    globe.showGroundAtmosphere = config.showGroundAtmosphere;

    // Atmosphere
    if (config.showSkyAtmosphere) {
      v.scene.skyAtmosphere.show = true;
    }

    // Dark space background
    v.scene.backgroundColor = Cesium.Color.fromCssColorString('#000510');

    // --- Imagery layers (day/night with automatic blending) ---
    setupImageryLayers(v, config).catch((err) => {
      console.error('Failed to set up imagery layers:', err);
    });

    // --- Camera initial position ---
    // Pitch of -90° means "look straight down" from the camera position,
    // which at 25 000 km altitude points directly at Earth's center —
    // keeping the globe centred in the viewport.
    v.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(
        config.defaultCamera.longitude,
        config.defaultCamera.latitude,
        config.defaultCamera.height
      ),
      orientation: {
        heading: 0,
        pitch: Cesium.Math.toRadians(-90),
        roll: 0,
      },
    });

    // --- Scene tweaks ---
    // Enable depth testing against terrain for proper occlusion
    v.scene.globe.depthTestAgainstTerrain = false;

    // Smoother camera controls
    v.scene.screenSpaceCameraController.enableTilt = true;
    v.scene.screenSpaceCameraController.enableLook = true;

    // Publish the viewer as state — all hooks that depend on it will now fire
    setViewer(v);

    return () => {
      if (v && !v.isDestroyed()) {
        v.destroy();
      }
      setViewer(null);
      initRef.current = false;
    };
  }, []); // Initialize once — config changes don't re-create the viewer

  return viewer;
};

/**
 * Sets up day and night imagery layers.
 * Uses Cesium's built-in dayAlpha/nightAlpha to smoothly blend
 * between day and night textures based on sun illumination.
 */
async function setupImageryLayers(
  viewer: Cesium.Viewer,
  config: CesiumConfiguration
): Promise<void> {
  // Day imagery layer — visible during daytime, fades at night
  const dayProvider = await Cesium.SingleTileImageryProvider.fromUrl(
    config.dayTextureUrl
  );
  const dayLayer = viewer.imageryLayers.addImageryProvider(dayProvider);
  dayLayer.dayAlpha = 1.0;
  dayLayer.nightAlpha = 0.15; // Slight visibility at night for geographic context

  // Night imagery layer (city lights) — visible only at night
  const nightProvider = await Cesium.SingleTileImageryProvider.fromUrl(
    config.nightTextureUrl
  );
  const nightLayer = viewer.imageryLayers.addImageryProvider(nightProvider);
  nightLayer.dayAlpha = 0.0;
  nightLayer.nightAlpha = 1.0;
}
