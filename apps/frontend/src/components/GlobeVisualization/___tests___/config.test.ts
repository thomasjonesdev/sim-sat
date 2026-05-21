import { describe, it, expect } from 'vitest';
import { defaultCesiumConfig, mergeCesiumConfig, EARTH_RADIUS_METERS } from '../config/cesiumConfig';

describe('Cesium Configuration', () => {
  describe('defaultCesiumConfig', () => {
    it('has correct lighting defaults', () => {
      expect(defaultCesiumConfig.enableLighting).toBe(true);
      expect(defaultCesiumConfig.showGroundAtmosphere).toBe(true);
      expect(defaultCesiumConfig.showSkyAtmosphere).toBe(true);
    });

    it('has correct imagery texture URLs', () => {
      expect(defaultCesiumConfig.dayTextureUrl).toBe('/earth-day.jpg');
      expect(defaultCesiumConfig.nightTextureUrl).toBe('/earth-night.jpg');
    });

    it('has correct camera defaults', () => {
      expect(defaultCesiumConfig.defaultCamera.longitude).toBe(-75.0);
      expect(defaultCesiumConfig.defaultCamera.latitude).toBe(30.0);
      expect(defaultCesiumConfig.defaultCamera.height).toBe(25_000_000);
    });

    it('has correct satellite rendering defaults', () => {
      expect(defaultCesiumConfig.selectedSatellitePixelSize).toBe(14);
      expect(defaultCesiumConfig.normalSatellitePixelSize).toBe(7);
      expect(defaultCesiumConfig.selectedOutlineWidth).toBe(2);
    });

    it('has correct path rendering defaults', () => {
      expect(defaultCesiumConfig.pathWidth).toBe(1.5);
    });

    it('has correct performance defaults', () => {
      expect(defaultCesiumConfig.targetFrameRate).toBe(60);
      expect(defaultCesiumConfig.requestRenderMode).toBe(false);
    });

    it('has correct interaction defaults', () => {
      expect(defaultCesiumConfig.enablePointerInteraction).toBe(true);
    });

    it('has empty Ion access token by default', () => {
      expect(defaultCesiumConfig.ionAccessToken).toBe('');
    });
  });

  describe('EARTH_RADIUS_METERS', () => {
    it('has correct value', () => {
      expect(EARTH_RADIUS_METERS).toBe(6_371_000);
    });
  });

  describe('mergeCesiumConfig', () => {
    it('returns default config when no custom config provided', () => {
      const merged = mergeCesiumConfig();
      expect(merged).toEqual(defaultCesiumConfig);
    });

    it('merges custom config with defaults', () => {
      const customConfig = {
        enableLighting: false,
        pathWidth: 3,
        targetFrameRate: 30,
      };

      const merged = mergeCesiumConfig(customConfig);
      
      expect(merged.enableLighting).toBe(false);
      expect(merged.pathWidth).toBe(3);
      expect(merged.targetFrameRate).toBe(30);
      
      // Should keep other defaults
      expect(merged.showGroundAtmosphere).toBe(true);
      expect(merged.dayTextureUrl).toBe('/earth-day.jpg');
    });

    it('merges camera config properly', () => {
      const customConfig = {
        defaultCamera: {
          longitude: 0,
          latitude: 0,
          height: 10_000_000,
        },
      };

      const merged = mergeCesiumConfig(customConfig);
      
      expect(merged.defaultCamera.longitude).toBe(0);
      expect(merged.defaultCamera.latitude).toBe(0);
      expect(merged.defaultCamera.height).toBe(10_000_000);
    });

    it('handles partial camera config', () => {
      const customConfig = {
        defaultCamera: {
          height: 30_000_000,
        } as typeof defaultCesiumConfig.defaultCamera,
      };

      const merged = mergeCesiumConfig(customConfig);
      
      expect(merged.defaultCamera.height).toBe(30_000_000);
      // Other camera defaults should be preserved
      expect(merged.defaultCamera.longitude).toBe(-75.0);
      expect(merged.defaultCamera.latitude).toBe(30.0);
    });

    it('does not mutate original config', () => {
      const originalDefault = { ...defaultCesiumConfig };
      const customConfig = {
        enableLighting: false,
      };

      mergeCesiumConfig(customConfig);
      
      // Original should be unchanged
      expect(defaultCesiumConfig.enableLighting).toBe(originalDefault.enableLighting);
    });

    it('handles complex custom configurations', () => {
      const complexConfig = {
        enableLighting: false,
        showGroundAtmosphere: false,
        dayTextureUrl: '/custom-day.jpg',
        nightTextureUrl: '/custom-night.jpg',
        selectedSatellitePixelSize: 20,
        normalSatellitePixelSize: 10,
        pathWidth: 3,
        targetFrameRate: 30,
        requestRenderMode: true,
        enablePointerInteraction: false,
        ionAccessToken: 'test-token',
        defaultCamera: {
          longitude: 10,
          latitude: 20,
          height: 5_000_000,
        },
      };

      const merged = mergeCesiumConfig(complexConfig);
      
      expect(merged.enableLighting).toBe(false);
      expect(merged.showGroundAtmosphere).toBe(false);
      expect(merged.dayTextureUrl).toBe('/custom-day.jpg');
      expect(merged.nightTextureUrl).toBe('/custom-night.jpg');
      expect(merged.selectedSatellitePixelSize).toBe(20);
      expect(merged.normalSatellitePixelSize).toBe(10);
      expect(merged.pathWidth).toBe(3);
      expect(merged.targetFrameRate).toBe(30);
      expect(merged.requestRenderMode).toBe(true);
      expect(merged.enablePointerInteraction).toBe(false);
      expect(merged.ionAccessToken).toBe('test-token');
      expect(merged.defaultCamera.longitude).toBe(10);
      expect(merged.defaultCamera.latitude).toBe(20);
      expect(merged.defaultCamera.height).toBe(5_000_000);
      
      // Should keep defaults for unspecified values
      expect(merged.showSkyAtmosphere).toBe(true);
      expect(merged.selectedOutlineWidth).toBe(2);
    });
  });
});
