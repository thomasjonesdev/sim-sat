import React, { useEffect, useRef, useCallback, useMemo, useState } from 'react';
import Globe from 'react-globe.gl';
import * as THREE from 'three';
import type { SatelliteData, SimulationConfig, OrbitalPath } from '@sim-sat/shared';

interface GlobeVisualizationProps {
  satellites: SatelliteData[];
  orbitalPaths: OrbitalPath[];
  config: SimulationConfig;
  selectedSatellite: SatelliteData | null;
}

export const GlobeVisualization: React.FC<GlobeVisualizationProps> = ({
  satellites,
  orbitalPaths,
  config,
  selectedSatellite
}) => {
  const globeRef = useRef<any>(null);
  const userInteractingRef = useRef<boolean>(false);
  const lastUserInteractionRef = useRef<number>(0);
  const configRef = useRef(config);
  const selectedSatelliteRef = useRef(selectedSatellite);
  
  // Update refs when props change
  configRef.current = config;
  selectedSatelliteRef.current = selectedSatellite;
  // No throttling needed anymore since orbital paths are decoupled from satellite updates
  const satelliteData = satellites;

  // Memoize satellite objects to prevent unnecessary re-renders affecting paths
  const satelliteObjectsMemo = useMemo(() => {
    return satelliteData
      .filter(sat => sat && sat.position && sat.position.lat !== undefined && sat.position.lng !== undefined)
      .map(sat => ({
        name: sat.name,
        lat: sat.position.lat,
        lng: sat.position.lng,
        alt: Math.max(0.01, (sat.position.alt || 0) + 0.01),
        color: sat.color,
        active: sat.active,
        isSelected: selectedSatellite && sat.name === selectedSatellite.name
      }));
  }, [satelliteData, selectedSatellite]);

  // Transform orbital paths from backend (these are complete orbits calculated with TLE data)
  const pathData = useMemo(() => {
    if (!config.showPaths) return [];
    
    return orbitalPaths
      .filter(path => path && path.coords && Array.isArray(path.coords) && path.coords.length > 10)
      .map(path => ({
        name: path.name,
        coords: path.coords.map(coord => ({
          lat: coord[0],
          lng: coord[1],
          alt: coord[2] // Use the actual altitude from TLE calculations
        })),
        color: path.color || '#ffffff'
      }));
  }, [orbitalPaths, config.showPaths]);

  // Handle user interaction detection
  const handleUserInteraction = useCallback(() => {
    userInteractingRef.current = true;
    lastUserInteractionRef.current = Date.now();
    
    // Auto-resume follow mode after 3 seconds of no interaction
    setTimeout(() => {
      if (Date.now() - lastUserInteractionRef.current >= 3000) {
        userInteractingRef.current = false;
      }
    }, 3000);
  }, []);

  // Smooth follow mode using orbit controls for natural movement - uses refs for stable callback
  const updateFollowMode = useCallback(() => {
    const currentConfig = configRef.current;
    const currentSatellite = selectedSatelliteRef.current;
    
    if (currentConfig.isFollowing && currentSatellite && currentSatellite.position && globeRef.current) {
      // Only follow if user isn't currently interacting
      if (!userInteractingRef.current) {
        const { lat, lng } = currentSatellite.position;
        if (lat !== undefined && lng !== undefined) {
          // Get the orbit controls and globe utilities
          const controls = globeRef.current.controls();
          
          if (controls) {
            // Get the target position in 3D space
            const targetCoords = globeRef.current.getCoords(lat, lng, 0);
            
            if (targetCoords) {
              // Smoothly move the camera target to the satellite position
              controls.target.lerp(
                new THREE.Vector3(targetCoords.x, targetCoords.y, targetCoords.z),
                0.02 // Small lerp factor for smooth movement
              );
              
              // Enable damping for smoother movement
              controls.enableDamping = true;
              controls.dampingFactor = 0.05;
              
              // Update the controls to apply changes
              controls.update();
            }
          }
        }
      }
    }
  }, []); // Empty dependencies - function reads current state from refs

  // Set up follow mode with frequent updates for smooth movement
  useEffect(() => {
    if (config.isFollowing && selectedSatellite) {
      const followInterval = setInterval(() => {
        updateFollowMode();
      }, 50); // Update every 50ms for very smooth movement

      return () => clearInterval(followInterval);
    }
  }, [config.isFollowing, selectedSatellite?.name, updateFollowMode]); // Stable dependencies

  // Auto-resume follow mode after user interaction timeout
  useEffect(() => {
    const checkUserInteraction = setInterval(() => {
      if (userInteractingRef.current && 
          Date.now() - lastUserInteractionRef.current >= 3000) {
        userInteractingRef.current = false;
      }
    }, 1000);

    return () => clearInterval(checkUserInteraction);
  }, []);

  // Custom satellite rendering function
  const objectThreeObject = useCallback((d: any) => {
    const isSelected = d.isSelected;
    const geometry = new THREE.SphereGeometry(isSelected ? 2.5 : 1.2);
    const material = new THREE.MeshLambertMaterial({ 
      color: d.color,
      transparent: true,
      opacity: d.active ? 1.0 : 0.5,
      emissive: isSelected ? new THREE.Color(d.color).multiplyScalar(0.3) : new THREE.Color(0x000000)
    });
    const mesh = new THREE.Mesh(geometry, material);
    
    // Add pulsing glow effect for selected satellite
    if (isSelected) {
      const glowGeometry = new THREE.SphereGeometry(4.0);
      const glowMaterial = new THREE.MeshBasicMaterial({
        color: d.color,
        transparent: true,
        opacity: 0.2
      });
      const glowMesh = new THREE.Mesh(glowGeometry, glowMaterial);
      
      // Add pulsing animation
      const startTime = Date.now();
      const animate = () => {
        const elapsed = Date.now() - startTime;
        const pulse = Math.sin(elapsed * 0.005) * 0.5 + 0.5;
        glowMaterial.opacity = 0.1 + pulse * 0.3;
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
  }, [selectedSatellite]);

  console.log('🌍 Globe rendering - Satellites:', satelliteObjectsMemo.length, 'Dynamic Orbital Paths:', pathData.length);
  console.log('📊 Rendering status:', {
    showPaths: config.showPaths,
    dynamicPathsAvailable: orbitalPaths.length,
    pathsRendering: pathData.length,
    satellitesRendering: satelliteObjectsMemo.length
  });
  if (pathData.length > 0) {
    console.log('Dynamic path sample:', { 
      name: pathData[0].name, 
      points: pathData[0].coords.length,
      segmentType: 'centered on satellite',
      sampleAltitude: pathData[0].coords[0]?.alt.toFixed(4)
    });
  }

  return (
    <Globe
      ref={globeRef}
      width={window.innerWidth}
      height={window.innerHeight}
      backgroundColor="#0a0a0a"
      globeOffset={[-300, 0]} // Offset globe to the left to center it in the available space
      
      // Globe styling
      globeImageUrl="https://cdn.jsdelivr.net/npm/three-globe/example/img/earth-blue-marble.jpg"
      atmosphereColor="#4a9eff"
      atmosphereAltitude={0.15}
      
      // Enable interactions with user detection
      enablePointerInteraction={true}
      onZoom={handleUserInteraction}
      
      // Satellite objects
      objectsData={satelliteObjectsMemo}
      objectLat="lat"
      objectLng="lng"
      objectAltitude="alt"
      objectThreeObject={objectThreeObject}
      
      // Static orbital paths calculated from TLE data - no animations
      pathsData={pathData}
      pathPoints={d => d.coords}
      pathPointLat={coord => coord.lat}
      pathPointLng={coord => coord.lng}
      pathPointAlt={coord => coord.alt}
      pathColor={(d: any) => d.color}
      pathStroke={1}
      pathResolution={3} // Higher resolution for smoother paths
      pathDashAnimateTime={0}
      pathTransitionDuration={0} // Disable path drawing animation
      
      // Performance optimizations
      rendererConfig={{
        antialias: true,
        alpha: true,
        powerPreference: "high-performance"
      }}
    />
  );
}; 