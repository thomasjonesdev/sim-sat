import React, { useEffect, useRef, useCallback, useMemo, useState } from 'react';
import Globe from 'react-globe.gl';
import * as THREE from 'three';
import type { SatelliteData, SimulationConfig, OrbitalPath, SunPosition } from '@sim-sat/shared';
import { ShaderMaterial, Vector2 } from 'three';
import { TextureLoader } from 'three';

interface GlobeVisualizationProps {
  satellites: SatelliteData[];
  orbitalPaths: OrbitalPath[];
  config: SimulationConfig;
  selectedSatellite: SatelliteData | null;
  sunPosition: SunPosition | null;
}

export const GlobeVisualization: React.FC<GlobeVisualizationProps> = ({
  satellites,
  orbitalPaths,
  config,
  selectedSatellite,
  sunPosition
}) => {
  const globeRef = useRef<any>(null);
  const userInteractingRef = useRef<boolean>(false);
  const lastUserInteractionRef = useRef<number>(0);
  const followingRef = useRef<boolean>(false);
  const selectedSatelliteRef = useRef<SatelliteData | null>(null);
  const orbitControlsRef = useRef<any>(null);
  const enhancementAttemptedRef = useRef<boolean>(false);
  const [isGlobeReady, setIsGlobeReady] = useState(false);
  
  // Update refs when props change - use refs to avoid recreating intervals
  followingRef.current = config.isFollowing;
  selectedSatelliteRef.current = selectedSatellite;

  // Memoize satellite objects to prevent unnecessary re-renders affecting paths
  const satelliteObjectsMemo = useMemo(() => {
    return satellites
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
  }, [satellites, selectedSatellite]);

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

  // Initialize globe and orbit controls
  useEffect(() => {
    if (globeRef.current && !isGlobeReady) {
      console.log('🌍 Globe ready, initializing orbit controls...');
      
      // Wait a bit for globe to fully initialize
      const tryInitializeControls = (attempt = 1) => {
        console.log(`🔄 Attempting to initialize controls (attempt ${attempt})`);
        const controls = globeRef.current?.controls();
        console.log('🎮 Controls object:', controls);
        
        if (controls) {
          orbitControlsRef.current = controls;
          
          // Configure orbit controls for better following behavior
          controls.enableDamping = true;
          controls.dampingFactor = 0.05;
          controls.enablePan = true;
          controls.enableZoom = true;
          controls.enableRotate = true;
          controls.autoRotate = false;
          
          // Set up event listeners for user interaction detection
          const onControlsStart = () => {
            console.log('🎮 User interaction started - pausing follow mode');
            userInteractingRef.current = true;
            lastUserInteractionRef.current = Date.now();
          };
          
          const onControlsEnd = () => {
            console.log('🎮 User interaction ended');
            lastUserInteractionRef.current = Date.now();
            // Don't immediately set userInteractingRef to false - let the timeout handle it
          };
          
          controls.addEventListener('start', onControlsStart);
          controls.addEventListener('end', onControlsEnd);
          
          console.log('✅ Orbit controls initialized with interaction detection');
          setIsGlobeReady(true);
          console.log('🎯 Globe ready state set to true');
        } else {
          console.log(`❌ Controls not available on attempt ${attempt}`);
          if (attempt < 5) {
            setTimeout(() => tryInitializeControls(attempt + 1), 1000);
          } else {
            console.log('❌ Failed to initialize controls after 5 attempts, setting ready anyway');
            setIsGlobeReady(true);
          }
        }
      };
      
      // Start trying to initialize controls immediately, then with delays
      tryInitializeControls();
    }
  }, [isGlobeReady]); // Remove globeRef.current from dependencies since it's not stable

  // Handle user interaction timeout - resumes following after inactivity
  useEffect(() => {
    const checkUserInteraction = setInterval(() => {
      if (userInteractingRef.current && 
          Date.now() - lastUserInteractionRef.current >= 3000) {
        console.log('🎮 Resuming follow mode after inactivity');
        userInteractingRef.current = false;
      }
    }, 1000);

    return () => clearInterval(checkUserInteraction);
  }, []);

  // Enhanced follow mode using globe's built-in camera positioning
  const updateFollowMode = useCallback(() => {
    const isFollowing = followingRef.current;
    const currentSatellite = selectedSatelliteRef.current;
    const globe = globeRef.current;
    
    if (isFollowing && currentSatellite && currentSatellite.position && globe && isGlobeReady) {
      // Only follow if user isn't currently interacting
      if (!userInteractingRef.current) {
        const { lat, lng, alt } = currentSatellite.position;
        if (lat !== undefined && lng !== undefined) {
          try {
            // Get current camera position to maintain smooth movement
            const currentPov = globe.pointOfView();
            
            // Calculate target position with appropriate altitude for good viewing
            const targetAlt = Math.max(alt * 1.5, 2.5); // Stay at least 2.5 globe radii out, or 1.5x satellite altitude
            
            // Smoothly interpolate to new position
            const lerpFactor = 0.02; // Slightly larger for more visible movement
            const newLat = currentPov.lat + (lat - currentPov.lat) * lerpFactor;
            const newLng = currentPov.lng + (lng - currentPov.lng) * lerpFactor;
            const newAlt = currentPov.altitude + (targetAlt - currentPov.altitude) * lerpFactor;
            
            // Update camera position using globe's built-in method
            globe.pointOfView({
              lat: newLat,
              lng: newLng,
              altitude: newAlt
            }, 0); // 0 duration for smooth manual transition
            
            console.log(`🎯 Following ${currentSatellite.name}: lat=${newLat.toFixed(2)}, lng=${newLng.toFixed(2)}, alt=${newAlt.toFixed(2)}`);
            
          } catch (error) {
            console.warn('Follow mode update failed:', error);
          }
        }
      }
    }
  }, [isGlobeReady]);

  // Set up follow mode with smooth updates
  useEffect(() => {
    if (!isGlobeReady) return;
    
    let followInterval: NodeJS.Timeout;
    
    if (config.isFollowing && selectedSatellite) {
      console.log(`🎯 Starting follow mode for ${selectedSatellite.name}`);
      
      // Use requestAnimationFrame for smoother updates
      const updateFollow = () => {
        updateFollowMode();
        if (followingRef.current && selectedSatelliteRef.current) {
          requestAnimationFrame(updateFollow);
        }
      };
      
      // Start the animation loop immediately
      requestAnimationFrame(updateFollow);
      
      // Fallback interval for cases where requestAnimationFrame might not work
      followInterval = setInterval(() => {
        updateFollowMode();
      }, 50);
      
    } else if (!config.isFollowing) {
      console.log('🎯 Follow mode disabled');
    }

    return () => {
      if (followInterval) {
        clearInterval(followInterval);
      }
    };
  }, [config.isFollowing, selectedSatellite?.name, updateFollowMode, isGlobeReady]);

  // Day/Night cycle shader material
  const [globeMaterial, setGlobeMaterial] = useState<THREE.Material | null>(null);

  // Custom shader for day/night cycle
  const dayNightShader = {
    vertexShader: `
      varying vec3 vNormal;
      varying vec2 vUv;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      #define PI 3.141592653589793
      uniform sampler2D dayTexture;
      uniform sampler2D nightTexture;
      uniform vec2 sunPosition;
      uniform vec2 globeRotation;
      varying vec3 vNormal;
      varying vec2 vUv;

      float toRad(in float a) {
        return a * PI / 180.0;
      }

      vec3 Polar2Cartesian(in vec2 c) { // [lng, lat]
        float theta = toRad(90.0 - c.x);
        float phi = toRad(90.0 - c.y);
        return vec3( // x,y,z
          sin(phi) * cos(theta),
          cos(phi),
          sin(phi) * sin(theta)
        );
      }

      void main() {
        float invLon = toRad(globeRotation.x);
        float invLat = -toRad(globeRotation.y);
        mat3 rotX = mat3(
          1, 0, 0,
          0, cos(invLat), -sin(invLat),
          0, sin(invLat), cos(invLat)
        );
        mat3 rotY = mat3(
          cos(invLon), 0, sin(invLon),
          0, 1, 0,
          -sin(invLon), 0, cos(invLon)
        );
        vec3 rotatedSunDirection = rotX * rotY * Polar2Cartesian(sunPosition);
        float intensity = dot(normalize(vNormal), normalize(rotatedSunDirection));
        vec4 dayColor = texture2D(dayTexture, vUv);
        vec4 nightColor = texture2D(nightTexture, vUv);
        float blendFactor = smoothstep(-0.1, 0.1, intensity);
        gl_FragColor = mix(nightColor, dayColor, blendFactor);
      }
    `
  };

  // PROPER API APPROACH: Load textures first, then create material
  useEffect(() => {
    if (!isGlobeReady) {
      console.log('⏳ Globe not ready yet, skipping material creation');
      return;
    }

    console.log('🎯 Globe ready, creating custom material using proper API');
    
    // Prevent multiple creation attempts
    if (enhancementAttemptedRef.current) {
      console.log('⏭️ Material already created, skipping');
      return;
    }
    enhancementAttemptedRef.current = true;
    
    // Load textures FIRST, then create material
    const loader = new THREE.TextureLoader();
    
    Promise.all([
      loader.loadAsync('/earth-day.jpg'),
      loader.loadAsync('/earth-night.jpg')
    ]).then(([dayTexture, nightTexture]) => {
      console.log('✅ Both textures loaded successfully');
      console.log('   - Day texture:', dayTexture.image?.width, 'x', dayTexture.image?.height);
      console.log('   - Night texture:', nightTexture.image?.width, 'x', nightTexture.image?.height);
      
          // Configure textures properly for earth
    dayTexture.wrapS = dayTexture.wrapT = THREE.ClampToEdgeWrapping;
    nightTexture.wrapS = nightTexture.wrapT = THREE.ClampToEdgeWrapping;
    dayTexture.generateMipmaps = nightTexture.generateMipmaps = false;
    
    // DEBUGGING: Check texture properties
    console.log('🔍 Day texture debug:', {
      loaded: dayTexture.image !== undefined,
      width: dayTexture.image?.width,
      height: dayTexture.image?.height,
      format: dayTexture.format,
      type: dayTexture.type,
      flipY: dayTexture.flipY
    });
    console.log('🔍 Night texture debug:', {
      loaded: nightTexture.image !== undefined,
      width: nightTexture.image?.width,
      height: nightTexture.image?.height,
      format: nightTexture.format,
      type: nightTexture.type,
      flipY: nightTexture.flipY
    });
      
          // Force texture updates and proper binding
          dayTexture.needsUpdate = true;
      nightTexture.needsUpdate = true;
      
      // DEBUGGING: Check if globe is ready and log texture state
    console.log('🔍 Globe ref current:', !!globeRef.current);
    console.log('🔍 Day texture state:', {
      image: !!dayTexture.image,
      isLoaded: dayTexture.image?.complete,
      src: dayTexture.image?.src,
      naturalWidth: dayTexture.image?.naturalWidth,
      naturalHeight: dayTexture.image?.naturalHeight
    });
    
    // APPROACH 1: Try different material configurations
    const basicMaterial = new THREE.MeshBasicMaterial({
      map: dayTexture,
      transparent: true,
      side: THREE.FrontSide
    });
    
    // Force material and texture updates
    basicMaterial.needsUpdate = true;
    dayTexture.needsUpdate = true;
    
    // APPROACH 2: Also try setting it immediately
    setGlobeMaterial(basicMaterial);
      
    }).catch((error) => {
      console.warn('⚠️ Failed to load textures:', error);
    });
    
  }, [isGlobeReady]);

  // Update sun position in shader exactly like working example
  useEffect(() => {
    if (!globeMaterial || !sunPosition) {
      console.log('⏳ Waiting for material or sun position...', { globeMaterial: !!globeMaterial, sunPosition: !!sunPosition });
      return;
    }

    // Update sun position exactly like working example: material.uniforms.sunPosition.value.set(lng, lat)
    if ('uniforms' in globeMaterial) {
      (globeMaterial as THREE.ShaderMaterial).uniforms.sunPosition.value.set(sunPosition.lng, sunPosition.lat);
      console.log(`☀️ Sun position updated like working example: (${sunPosition.lng.toFixed(1)}°, ${sunPosition.lat.toFixed(1)}°)`);
    }
  }, [sunPosition, globeMaterial]);

  // Handle globe rotation exactly like working example
  const handleGlobeMove = useCallback((coords: any) => {
    if (globeMaterial && coords && typeof coords.lat === 'number' && typeof coords.lng === 'number') {
      // Update globe rotation exactly like working example: material.uniforms.globeRotation.value.set(lng, lat)
      if ('uniforms' in globeMaterial) {
        (globeMaterial as THREE.ShaderMaterial).uniforms.globeRotation.value.set(coords.lng, coords.lat);
        console.log(`🌍 Globe rotation updated like working example: (${coords.lng.toFixed(1)}°, ${coords.lat.toFixed(1)}°)`);
      }
    }
  }, [globeMaterial]);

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
  console.log('📊 Following status:', {
    isFollowing: config.isFollowing,
    selectedSatellite: selectedSatellite?.name,
    userInteracting: userInteractingRef.current,
    globeReady: isGlobeReady
  });

  return (
    <Globe
      ref={globeRef}
      width={window.innerWidth}
      height={window.innerHeight}
      backgroundImageUrl="/night-sky.png"
      globeOffset={[-300, 0]} // Offset globe to the left to center it in the available space
      
      // STEP 1: Test ONLY globeImageUrl first (remove custom material completely)
      globeImageUrl="/earth-day.jpg"
      // DEBUGGING: Remove custom material to test basic functionality
      // {...(globeMaterial && { globeMaterial })}
      
      // DEBUGGING: Explicitly set waitForGlobeReady to false to avoid loading issues
      waitForGlobeReady={false}
      
      atmosphereColor="#4a9eff"
      atmosphereAltitude={0.15}
      
      // Update globe rotation in shader on zoom/pan and other interactions
      onZoom={handleGlobeMove}
      onGlobeClick={handleGlobeMove}
      
      // Enable interactions - orbit controls will handle user interaction detection
      enablePointerInteraction={true}
      
      // Satellite objects
      objectsData={satelliteObjectsMemo}
      objectLat="lat"
      objectLng="lng"
      objectAltitude="alt"
      objectThreeObject={objectThreeObject}
      
      // Static orbital paths calculated from TLE data - no animations
      pathsData={pathData}
      pathPoints={(d: any) => d.coords}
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
      
      // Callback when globe is ready
      onGlobeReady={() => {
        console.log('🌍 Globe initialization complete');
        
        // DEBUGGING: Check globe scene and materials
        setTimeout(() => {
          if (globeRef.current) {
            const scene = globeRef.current.scene();
            const renderer = globeRef.current.renderer();
            console.log('🔍 Globe debugging:', {
              scene: !!scene,
              renderer: !!renderer,
              sceneChildren: scene?.children?.length
            });
            
            // Look for the globe mesh in the scene
            scene?.traverse((child: any) => {
              if (child.type === 'Mesh' && child.geometry?.type === 'SphereGeometry') {
                console.log('🌍 Found globe mesh:', {
                  material: child.material?.type,
                  map: !!child.material?.map,
                  mapImage: !!child.material?.map?.image,
                  visible: child.visible
                });
              }
            });
          }
        }, 500);
        
        // Force a re-render to trigger controls initialization
        if (!isGlobeReady) {
          setTimeout(() => {
            console.log('🔄 Globe ready callback - attempting to initialize controls');
            const controls = globeRef.current?.controls();
            if (controls && !isGlobeReady) {
              console.log('✅ Controls available via onGlobeReady callback');
              setIsGlobeReady(true);
            }
          }, 100);
        }
      }}
    />
  );
}; 