import { useEffect, useRef, useCallback } from 'react';
import type { GlobeMethods } from 'react-globe.gl';
import type { SatelliteData } from '@sim-sat/shared';

interface UseFollowModeOptions {
  lerpFactor?: number;
  minAltitude?: number;
  altitudeMultiplier?: number;
}

interface UseFollowModeReturn {
  updateFollowMode: () => void;
}

export const useFollowMode = (
  isFollowing: boolean,
  selectedSatellite: SatelliteData | null,
  isUserInteracting: boolean,
  isGlobeReady: boolean,
  globeRef: React.RefObject<GlobeMethods | undefined>,
  options: UseFollowModeOptions = {}
): UseFollowModeReturn => {
  const {
    lerpFactor = 0.02,
    minAltitude = 2.5,
    altitudeMultiplier = 1.5
  } = options;

  const followingRef = useRef<boolean>(false);
  const selectedSatelliteRef = useRef<SatelliteData | null>(null);
  const userInteractingRef = useRef<boolean>(false);

  // Update refs when props change
  followingRef.current = isFollowing;
  selectedSatelliteRef.current = selectedSatellite;
  userInteractingRef.current = isUserInteracting;

  // Enhanced follow mode using globe's built-in camera positioning
  const updateFollowMode = useCallback(() => {
    const currentIsFollowing = followingRef.current;
    const currentSatellite = selectedSatelliteRef.current;
    const currentUserInteracting = userInteractingRef.current;
    const globe = globeRef.current;
    
    if (currentIsFollowing && currentSatellite && currentSatellite.position && globe && isGlobeReady) {
      // Only follow if user isn't currently interacting
      if (!currentUserInteracting) {
        const { lat, lng, alt } = currentSatellite.position;
        if (lat !== undefined && lng !== undefined) {
          try {
            // Get current camera position to maintain smooth movement
            const currentPov = globe.pointOfView();
            
            // Calculate target position with appropriate altitude for good viewing
            const targetAlt = Math.max(alt * altitudeMultiplier, minAltitude);
            
            // Smoothly interpolate to new position
            const newLat = currentPov.lat + (lat - currentPov.lat) * lerpFactor;
            const newLng = currentPov.lng + (lng - currentPov.lng) * lerpFactor;
            const newAlt = currentPov.altitude + (targetAlt - currentPov.altitude) * lerpFactor;
            
            // Update camera position using globe's built-in method
            globe.pointOfView({
              lat: newLat,
              lng: newLng,
              altitude: newAlt
            }, 0); // 0 duration for smooth manual transition
            
          } catch (error) {
            console.warn('Follow mode update failed:', error);
          }
        }
      }
    }
  }, [isGlobeReady, lerpFactor, minAltitude, altitudeMultiplier, globeRef]);

  // Set up follow mode with optimized updates
  useEffect(() => {
    if (!isGlobeReady) return;
    
    let animationId: number;
    
    if (isFollowing && selectedSatellite) {
      const updateFollow = () => {
        updateFollowMode();
        if (followingRef.current && selectedSatelliteRef.current) {
          animationId = requestAnimationFrame(updateFollow);
        }
      };
      
      animationId = requestAnimationFrame(updateFollow);
    }

    return () => {
      if (animationId) {
        cancelAnimationFrame(animationId);
      }
    };
  }, [isFollowing, selectedSatellite, updateFollowMode, isGlobeReady]);

  return {
    updateFollowMode
  };
}; 