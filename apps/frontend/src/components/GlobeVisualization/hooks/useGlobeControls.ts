import { useState, useEffect, useRef, useCallback } from 'react';
import type { GlobeMethods } from 'react-globe.gl';
import * as THREE from 'three';

interface UseGlobeControlsOptions {
  userInteractionTimeoutMs?: number;
  enableDamping?: boolean;
  dampingFactor?: number;
  autoRotate?: boolean;
}

interface UseGlobeControlsReturn {
  isGlobeReady: boolean;
  isUserInteracting: boolean;
  orbitControls: THREE.EventDispatcher | null;
  initializeControls: (globeRef: React.RefObject<GlobeMethods | undefined>) => void;
}

export const useGlobeControls = (
  options: UseGlobeControlsOptions = {}
): UseGlobeControlsReturn => {
  const {
    userInteractionTimeoutMs = 3000,
    enableDamping = true,
    dampingFactor = 0.05,
    autoRotate = false
  } = options;

  const [isGlobeReady, setIsGlobeReady] = useState<boolean>(false);
  // @ts-expect-error - mock data
  const [isUserInteracting, setIsUserInteracting] = useState<boolean>(false);
  const [orbitControls, setOrbitControls] = useState<THREE.EventDispatcher | null>(null);
  
  const userInteractingRef = useRef<boolean>(false);
  const lastUserInteractionRef = useRef<number>(0);
  const scheduleInteractionCheckRef = useRef<() => void>(() => {});

  // Handle user interaction timeout
  useEffect(() => {
    let timeoutId: NodeJS.Timeout;
    
    const scheduleCheck = () => {
      if (userInteractingRef.current) {
        timeoutId = setTimeout(() => {
          if (Date.now() - lastUserInteractionRef.current >= userInteractionTimeoutMs) {
            userInteractingRef.current = false;
            setIsUserInteracting(false);
          } else {
            scheduleCheck();
          }
        }, userInteractionTimeoutMs);
      }
    };
    
    scheduleInteractionCheckRef.current = scheduleCheck;

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [userInteractionTimeoutMs]);

  // Initialize globe controls
  const initializeControls = useCallback((globeRef: React.RefObject<GlobeMethods | undefined>) => {
    if (!globeRef.current || isGlobeReady) return;
    
    const tryInitializeControls = (attempt = 1) => {
      const controls = globeRef.current?.controls();
      
      if (controls) {
        setOrbitControls(controls);
        
        // Configure orbit controls
        controls.enableDamping = enableDamping;
        controls.dampingFactor = dampingFactor;
        controls.enablePan = true;
        controls.enableZoom = true;
        controls.enableRotate = true;
        controls.autoRotate = autoRotate;
        
        // Set up event listeners for user interaction detection
        const onControlsStart = () => {
          userInteractingRef.current = true;
          setIsUserInteracting(true);
          lastUserInteractionRef.current = Date.now();
          scheduleInteractionCheckRef.current();
        };
        
        const onControlsEnd = () => {
          lastUserInteractionRef.current = Date.now();
        };
        
        controls.addEventListener('start', onControlsStart);
        controls.addEventListener('end', onControlsEnd);
        
        setIsGlobeReady(true);
      } else if (attempt < 5) {
        setTimeout(() => tryInitializeControls(attempt + 1), 1000);
      } else {
        // Failed to initialize controls, but set ready anyway
        setIsGlobeReady(true);
      }
    };
    
    tryInitializeControls();
  }, [isGlobeReady, enableDamping, dampingFactor, autoRotate]);

  return {
    isGlobeReady,
    isUserInteracting: userInteractingRef.current,
    orbitControls,
    initializeControls
  };
}; 