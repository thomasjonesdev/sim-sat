import { useCallback } from 'react';
import * as THREE from 'three';
import type { ProcessedSatellite } from '../hooks/useGlobeData';

interface SatelliteRendererOptions {
  selectedSatelliteSize?: number;
  normalSatelliteSize?: number;
  glowSize?: number;
  glowOpacityBase?: number;
  glowOpacityRange?: number;
  animationThrottleFps?: number;
}

interface SatelliteRendererReturn {
  renderSatellite: (satellite: any) => THREE.Object3D;
}

export const useSatelliteRenderer = (
  options: SatelliteRendererOptions = {}
): SatelliteRendererReturn => {
  const {
    selectedSatelliteSize = 2.5,
    normalSatelliteSize = 1.2,
    glowSize = 4.0,
    glowOpacityBase = 0.1,
    glowOpacityRange = 0.3,
    animationThrottleFps = 30
  } = options;

  const renderSatellite = useCallback((satellite: any) => {
    const isSelected = satellite.isSelected;
    const geometry = new THREE.SphereGeometry(isSelected ? selectedSatelliteSize : normalSatelliteSize);
    const material = new THREE.MeshLambertMaterial({ 
      color: satellite.color,
      transparent: true,
      opacity: satellite.active ? 1.0 : 0.5,
      emissive: isSelected ? new THREE.Color(satellite.color).multiplyScalar(0.3) : new THREE.Color(0x000000)
    });
    const mesh = new THREE.Mesh(geometry, material);
    
    // Add pulsing glow effect for selected satellite
    if (isSelected) {
      const glowGeometry = new THREE.SphereGeometry(glowSize);
      const glowMaterial = new THREE.MeshBasicMaterial({
        color: satellite.color,
        transparent: true,
        opacity: 0.2
      });
      const glowMesh = new THREE.Mesh(glowGeometry, glowMaterial);
      
      // Throttled pulsing animation
      const startTime = Date.now();
      let lastAnimationTime = 0;
      const animate = () => {
        const now = Date.now();
        const frameTime = 1000 / animationThrottleFps;
        
        if (now - lastAnimationTime >= frameTime) {
          const elapsed = now - startTime;
          const pulse = Math.sin(elapsed * 0.005) * 0.5 + 0.5;
          glowMaterial.opacity = glowOpacityBase + pulse * glowOpacityRange;
          lastAnimationTime = now;
        }
        
        if (glowMesh.parent) {
          requestAnimationFrame(animate);
        }
      };
      animate();
      
      const group = new THREE.Group();
      group.add(mesh);
      group.add(glowMesh);
      return group;
    }
    
    return mesh;
  }, [
    selectedSatelliteSize,
    normalSatelliteSize,
    glowSize,
    glowOpacityBase,
    glowOpacityRange,
    animationThrottleFps
  ]);

  return {
    renderSatellite
  };
}; 