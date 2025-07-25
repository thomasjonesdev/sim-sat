import { describe, it, expect } from 'vitest';
import { defaultGlobeConfig, getGlobeDimensions, mergeGlobeConfig } from '../config/globeConfig';

// Mock window dimensions
Object.defineProperty(window, 'innerWidth', {
  writable: true,
  configurable: true,
  value: 1024,
});

Object.defineProperty(window, 'innerHeight', {
  writable: true,
  configurable: true,
  value: 768,
});

describe('Globe Configuration', () => {
  describe('defaultGlobeConfig', () => {
    it('has correct default values', () => {
      expect(defaultGlobeConfig.atmosphereColor).toBe("#4a9eff");
      expect(defaultGlobeConfig.atmosphereAltitude).toBe(0.15);
      expect(defaultGlobeConfig.backgroundImageUrl).toBe("/night-sky.png");
      expect(defaultGlobeConfig.globeOffset).toEqual([-300, 0]);
      expect(defaultGlobeConfig.pathStroke).toBe(1);
      expect(defaultGlobeConfig.pathResolution).toBe(3);
      expect(defaultGlobeConfig.pathDashAnimateTime).toBe(0);
      expect(defaultGlobeConfig.pathTransitionDuration).toBe(0);
      expect(defaultGlobeConfig.enablePointerInteraction).toBe(true);
      expect(defaultGlobeConfig.waitForGlobeReady).toBe(false);
    });

    it('has correct renderer config', () => {
      expect(defaultGlobeConfig.rendererConfig.antialias).toBe(true);
      expect(defaultGlobeConfig.rendererConfig.alpha).toBe(true);
      expect(defaultGlobeConfig.rendererConfig.powerPreference).toBe("high-performance");
    });
  });

  describe('getGlobeDimensions', () => {
    it('returns current window dimensions', () => {
      const dimensions = getGlobeDimensions();
      
      expect(dimensions.width).toBe(1024);
      expect(dimensions.height).toBe(768);
    });

    it('updates when window dimensions change', () => {
      Object.defineProperty(window, 'innerWidth', { value: 1920 });
      Object.defineProperty(window, 'innerHeight', { value: 1080 });
      
      const dimensions = getGlobeDimensions();
      
      expect(dimensions.width).toBe(1920);
      expect(dimensions.height).toBe(1080);
    });
  });

  describe('mergeGlobeConfig', () => {
    it('returns default config when no custom config provided', () => {
      const merged = mergeGlobeConfig();
      
      expect(merged).toEqual(defaultGlobeConfig);
    });

    it('merges custom config with defaults', () => {
      const customConfig = {
        atmosphereColor: "#ff0000",
        pathStroke: 2,
        enablePointerInteraction: false
      };

      const merged = mergeGlobeConfig(customConfig);
      
      expect(merged.atmosphereColor).toBe("#ff0000");
      expect(merged.pathStroke).toBe(2);
      expect(merged.enablePointerInteraction).toBe(false);
      
      // Should keep other defaults
      expect(merged.atmosphereAltitude).toBe(0.15);
      expect(merged.backgroundImageUrl).toBe("/night-sky.png");
    });

    it('merges renderer config properly', () => {
      const customConfig = {
        rendererConfig: {
          antialias: false,
          powerPreference: "low-power" as const
        }
      };
      // @ts-expect-error - mock data
      const merged = mergeGlobeConfig(customConfig);
      
      expect(merged.rendererConfig.antialias).toBe(false);
      expect(merged.rendererConfig.powerPreference).toBe("low-power");
      
      // Should keep default alpha
      expect(merged.rendererConfig.alpha).toBe(true);
    });

    it('handles partial renderer config', () => {
      const customConfig = {
        rendererConfig: {
          antialias: false
        }
      };
      // @ts-expect-error - mock data
      const merged = mergeGlobeConfig(customConfig);
      
      expect(merged.rendererConfig.antialias).toBe(false);
      expect(merged.rendererConfig.alpha).toBe(true);
      expect(merged.rendererConfig.powerPreference).toBe("high-performance");
    });

    it('does not mutate original config', () => {
      const originalDefault = { ...defaultGlobeConfig };
      const customConfig = {
        atmosphereColor: "#00ff00"
      };

      mergeGlobeConfig(customConfig);
      
      // Original should be unchanged
      expect(defaultGlobeConfig).toEqual(originalDefault);
    });

    it('handles complex custom configurations', () => {
      const complexConfig = {
        atmosphereColor: "#purple",
        globeOffset: [100, 50] as [number, number],
        pathStroke: 3,
        pathResolution: 5,
        rendererConfig: {
          antialias: false,
          alpha: false,
          powerPreference: "default" as const
        },
        enablePointerInteraction: false,
        waitForGlobeReady: true
      };

      const merged = mergeGlobeConfig(complexConfig);
      
      expect(merged.atmosphereColor).toBe("#purple");
      expect(merged.globeOffset).toEqual([100, 50]);
      expect(merged.pathStroke).toBe(3);
      expect(merged.pathResolution).toBe(5);
      expect(merged.rendererConfig.antialias).toBe(false);
      expect(merged.rendererConfig.alpha).toBe(false);
      expect(merged.rendererConfig.powerPreference).toBe("default");
      expect(merged.enablePointerInteraction).toBe(false);
      expect(merged.waitForGlobeReady).toBe(true);
      
      // Should keep defaults for unspecified values
      expect(merged.atmosphereAltitude).toBe(0.15);
      expect(merged.backgroundImageUrl).toBe("/night-sky.png");
    });
  });
}); 