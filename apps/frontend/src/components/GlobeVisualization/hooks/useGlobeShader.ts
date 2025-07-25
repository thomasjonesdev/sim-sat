import { useState, useEffect, useRef, useCallback } from 'react';
import { ShaderMaterial, Vector2, TextureLoader } from 'three';
import type { SunPosition } from '@sim-sat/shared';
import { dayNightShader } from '../shaders/dayNightShader';

interface UseGlobeShaderOptions {
  dayTextureUrl?: string;
  nightTextureUrl?: string;
  sunUpdateThrottleMs?: number;
  rotationUpdateThrottleMs?: number;
}

interface UseGlobeShaderReturn {
  globeMaterial: ShaderMaterial | null;
  isShaderReady: boolean;
  updateGlobeRotation: (coords: { lng: number; lat: number }) => void;
}

export const useGlobeShader = (
  sunPosition: SunPosition | null,
  options: UseGlobeShaderOptions = {}
): UseGlobeShaderReturn => {
  const {
    dayTextureUrl = '/earth-day.jpg',
    nightTextureUrl = '/earth-night.jpg',
    sunUpdateThrottleMs = 1000,
    rotationUpdateThrottleMs = 50
  } = options;

  const [globeMaterial, setGlobeMaterial] = useState<ShaderMaterial | null>(null);
  const [isShaderReady, setIsShaderReady] = useState<boolean>(false);
  
  const lastSunUpdateRef = useRef<number>(0);
  const lastShaderUpdateRef = useRef<number>(0);

  // Create the shader material
  useEffect(() => {
    Promise.all([
      new TextureLoader().loadAsync(dayTextureUrl),
      new TextureLoader().loadAsync(nightTextureUrl)
    ]).then(([dayTexture, nightTexture]) => {
      const material = new ShaderMaterial({
        uniforms: {
          dayTexture: { value: dayTexture },
          nightTexture: { value: nightTexture },
          sunPosition: { value: new Vector2() },
          globeRotation: { value: new Vector2() }
        },
        vertexShader: dayNightShader.vertexShader,
        fragmentShader: dayNightShader.fragmentShader
      });
      
      setGlobeMaterial(material);
      
      // Initialize globe rotation to (0, 0)
      material.uniforms.globeRotation.value.set(0, 0);
      material.needsUpdate = true;
      
      setIsShaderReady(true);
    }).catch((error) => {
      console.error('Failed to load day/night textures:', error);
    });
  }, [dayTextureUrl, nightTextureUrl]);

  // Update sun position in shader with throttling
  useEffect(() => {
    if (globeMaterial && isShaderReady) {
      if (sunPosition) {
        globeMaterial.uniforms.sunPosition.value.set(sunPosition.lng, sunPosition.lat);
        
        // Throttle sun position shader updates
        const now = Date.now();
        if (now - lastSunUpdateRef.current >= sunUpdateThrottleMs) {
          globeMaterial.needsUpdate = true;
          lastSunUpdateRef.current = now;
        }
      } else {
        // Fallback: Use test sun position
        const testSunLng = 0; // Greenwich longitude (noon)
        const testSunLat = 0; // Equatorial position
        globeMaterial.uniforms.sunPosition.value.set(testSunLng, testSunLat);
      }
    }
  }, [sunPosition, globeMaterial, isShaderReady, sunUpdateThrottleMs]);

  // Handle globe rotation with throttled shader updates
  const updateGlobeRotation = useCallback((coords: { lng: number; lat: number }) => {
    if (globeMaterial && coords && isShaderReady) {
      globeMaterial.uniforms.globeRotation.value.set(coords.lng, coords.lat);
      
      // Throttle shader updates to reduce GPU load
      const now = Date.now();
      if (now - lastShaderUpdateRef.current >= rotationUpdateThrottleMs) {
        globeMaterial.needsUpdate = true;
        lastShaderUpdateRef.current = now;
      }
    }
  }, [globeMaterial, isShaderReady, rotationUpdateThrottleMs]);

  return {
    globeMaterial,
    isShaderReady,
    updateGlobeRotation
  };
}; 