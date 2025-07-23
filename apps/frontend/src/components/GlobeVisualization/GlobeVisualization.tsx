import React, { useEffect, useRef, useCallback, useMemo, useState } from 'react';
import Globe, { GlobeMethods } from 'react-globe.gl';
import * as THREE from 'three';
import type { SatelliteData, SimulationConfig, OrbitalPath, SunPosition } from '@sim-sat/shared';
import { ShaderMaterial, Vector2, TextureLoader } from 'three';
import { useIsFollowing, useShowPaths } from '../../contexts/PreferencesContext';

interface GlobeVisualizationProps {
  satellites: SatelliteData[];
  orbitalPaths: OrbitalPath[];
  config: SimulationConfig;
  selectedSatellite: SatelliteData | null;
  sunPosition: SunPosition | null;
}

const GlobeVisualizationComponent: React.FC<GlobeVisualizationProps> = ({
  satellites,
  orbitalPaths,
  config,
  selectedSatellite,
  sunPosition
}) => {
  const [isFollowing] = useIsFollowing();
  const [showPaths] = useShowPaths();
  const globeRef = useRef<GlobeMethods | undefined>(undefined);
  const userInteractingRef = useRef<boolean>(false);
  const lastUserInteractionRef = useRef<number>(0);
  const followingRef = useRef<boolean>(false);
  const selectedSatelliteRef = useRef<SatelliteData | null>(null);
  const orbitControlsRef = useRef<THREE.EventDispatcher | null>(null);
  // const enhancementAttemptedRef = useRef<boolean>(false);
  const [isGlobeReady, setIsGlobeReady] = useState(false);
  const [globeMaterial, setGlobeMaterial] = useState<THREE.ShaderMaterial | null>(null);
  
  // Update refs when props change - use refs to avoid recreating intervals
  followingRef.current = isFollowing;
  selectedSatelliteRef.current = selectedSatellite;

  /**
   * Day/Night cycle shader implementation
   * 
   * This shader creates a realistic day/night terminator on the Earth globe by:
   * 1. Taking the sun's position in space and the globe's rotation
   * 2. Calculating how much sunlight hits each point on the surface
   * 3. Blending between day and night textures based on illumination
   * 
   * The shader accounts for the globe's current orientation so that the day/night
   * boundary moves correctly as the user rotates the view.
   */
  const dayNightShader = {
    /**
     * Vertex Shader
     * 
     * Prepares vertex data for the fragment shader by:
     * - Transforming vertex normal to view space for lighting calculations
     * - Passing through UV coordinates for texture sampling
     * - Computing final vertex position in clip space
     */
    vertexShader: `
      varying vec3 vNormal;    // Surface normal in view space (for lighting)
      varying vec2 vUv;        // Texture coordinates (for day/night textures)
      
      void main() {
        // Transform normal to view space and normalize for consistent lighting
        vNormal = normalize(normalMatrix * normal);
        
        // Pass through UV coordinates unchanged for texture sampling
        vUv = uv;
        
        // Transform vertex to final screen position
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    
    /**
     * Fragment Shader
     * 
     * Creates the day/night effect by:
     * 1. Converting sun position from polar to cartesian coordinates
     * 2. Applying globe rotation to account for current view orientation
     * 3. Calculating how much sunlight hits each surface point
     * 4. Smoothly blending between day and night textures
     */
    fragmentShader: `
      #define PI 3.141592653589793
      
      // Input textures and parameters
      uniform sampler2D dayTexture;     // Earth during daytime
      uniform sampler2D nightTexture;   // Earth during nighttime (city lights)
      uniform vec2 sunPosition;         // Sun's longitude and latitude
      uniform vec2 globeRotation;       // Current globe rotation (lng, lat)
      
      // Data from vertex shader
      varying vec3 vNormal;             // Surface normal at this fragment
      varying vec2 vUv;                 // Texture coordinates for this fragment

      /**
       * Convert degrees to radians
       */
      float toRad(in float a) {
        return a * PI / 180.0;
      }

      /**
       * Convert polar coordinates (longitude, latitude) to 3D cartesian coordinates
       * This transforms spherical coordinates into a 3D direction vector
       * 
       * @param c [longitude, latitude] in degrees
       * @return 3D unit vector pointing in that direction
       */
      vec3 Polar2Cartesian(in vec2 c) { // [lng, lat]
        float theta = toRad(90.0 - c.x);  // Convert longitude to spherical theta
        float phi = toRad(90.0 - c.y);    // Convert latitude to spherical phi
        return vec3( // Convert to cartesian coordinates
          sin(phi) * cos(theta),  // x component
          cos(phi),               // y component  
          sin(phi) * sin(theta)   // z component
        );
      }

      void main() {
        // Convert globe rotation to radians for matrix calculations
        float invLon = toRad(globeRotation.x);   // Longitude rotation
        float invLat = -toRad(globeRotation.y);  // Latitude rotation (inverted)
        
        /**
         * Create rotation matrices to account for globe's current orientation
         * This ensures the day/night terminator moves correctly as user rotates the view
         */
        
        // Rotation around X-axis (latitude adjustment)
        mat3 rotX = mat3(
          1, 0, 0,
          0, cos(invLat), -sin(invLat),
          0, sin(invLat), cos(invLat)
        );
        
        // Rotation around Y-axis (longitude adjustment)  
        mat3 rotY = mat3(
          cos(invLon), 0, sin(invLon),
          0, 1, 0,
          -sin(invLon), 0, cos(invLon)
        );
        
        /**
         * Calculate the sun's direction in the current globe coordinate system
         * 1. Convert sun position from polar to cartesian
         * 2. Apply rotations to match current globe orientation
         */
        vec3 rotatedSunDirection = rotX * rotY * Polar2Cartesian(sunPosition);
        
        /**
         * Calculate lighting intensity using the dot product
         * - When surface normal points toward sun: intensity = 1 (full daylight)
         * - When surface normal points away from sun: intensity = -1 (full night)
         * - When perpendicular: intensity = 0 (terminator line)
         */
        float intensity = dot(normalize(vNormal), normalize(rotatedSunDirection));
        
        // Sample the day and night textures at current fragment's UV coordinates
        vec4 dayColor = texture2D(dayTexture, vUv);
        vec4 nightColor = texture2D(nightTexture, vUv);
        
        /**
         * Create smooth transition between day and night
         * smoothstep creates a smooth S-curve between -0.1 and 0.1
         * This gives a realistic soft terminator instead of a hard line
         * - intensity < -0.1: blendFactor = 0 (full night)
         * - intensity > 0.1:  blendFactor = 1 (full day)  
         * - between: smooth transition (twilight zone)
         */
        float blendFactor = smoothstep(-0.1, 0.1, intensity);
        
        // Mix day and night textures based on calculated blend factor
        gl_FragColor = mix(nightColor, dayColor, blendFactor);
      }
    `
  };

  // Create the shader material exactly like the working example
  useEffect(() => {
    // console.log('🌅 Loading textures for day/night shader...');
    
    Promise.all([
      new TextureLoader().loadAsync('/earth-day.jpg'),
      new TextureLoader().loadAsync('/earth-night.jpg')
    ]).then(([dayTexture, nightTexture]) => {
      // console.log('✅ Day/night textures loaded successfully');
      // console.log('🔍 Texture details:', {
      //   dayTexture: { width: dayTexture.image?.width, height: dayTexture.image?.height },
      //   nightTexture: { width: nightTexture.image?.width, height: nightTexture.image?.height }
      // });
      
      // Create shader material exactly like the working example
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
      
      // console.log('🔍 Created shader material with uniforms:', {
      //   dayTexture: !!material.uniforms.dayTexture.value,
      //   nightTexture: !!material.uniforms.nightTexture.value,
      //   sunPosition: material.uniforms.sunPosition.value,
      //   globeRotation: material.uniforms.globeRotation.value
      // });
      
      setGlobeMaterial(material);
      // console.log('🌍 Day/night shader material created and set');
      
      // Initialize globe rotation to (0, 0) for testing
      material.uniforms.globeRotation.value.set(0, 0);
      // console.log('🔄 Initialized globe rotation to (0, 0)');
      
      // Check for shader compilation errors
      material.needsUpdate = true;
      setTimeout(() => {
        // if (material.fragmentShader && material.vertexShader) {
        //   console.log('✅ Shader compilation appears successful');
        // }
        
        // Check if the material was compiled successfully
        if (globeRef.current) {
          const renderer = globeRef.current.renderer();
          if (renderer) {
            // Force a render to trigger any compilation errors
            try {
              const scene = globeRef.current.scene();
              const camera = globeRef.current.camera();
              renderer.render(scene, camera);
              // console.log('✅ Test render successful - no shader errors');
            } catch (error) {
              console.error('Shader render error:', error);
            }
          }
        }
        
        // Force a globe rotation update now that material is ready
        if (globeRef.current) {
          const currentPov = globeRef.current.pointOfView();
          if (currentPov) {
            // console.log('🔄 Forcing globe rotation update with material ready:', currentPov);
            handleGlobeRotation({ lng: currentPov.lng || 0, lat: currentPov.lat || 0 });
          }
        }
      }, 100);
    }).catch(() => {
      // console.error('❌ Failed to load day/night textures:', error);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update sun position in shader with throttling for better performance
  const lastSunUpdateRef = useRef<number>(0);
  useEffect(() => {
    if (globeMaterial) {
      // Debug: Log sun position data with full details
      // console.log('🔍 Sun position debug:', {
      //   received: !!sunPosition,
      //   data: sunPosition
      // });
      
      if (sunPosition) {
        // Use the backend sun position - backend sends lng as longitude and lat as declination (which is correct)
        globeMaterial.uniforms.sunPosition.value.set(sunPosition.lng, sunPosition.lat);
        // console.log(`☀️ Sun position updated from backend: lng=${sunPosition.lng.toFixed(2)}°, lat=${sunPosition.lat.toFixed(2)}° (declination)`);
        
        // Throttle sun position shader updates (sun doesn't change that fast)
        const now = Date.now();
        if (now - lastSunUpdateRef.current >= 1000) { // Only update shader every second
          globeMaterial.needsUpdate = true;
          lastSunUpdateRef.current = now;
        }
      } else {
        // Fallback: Use a test sun position that should definitely show day/night terminator
        const testSunLng = 0; // Greenwich longitude (noon)
        const testSunLat = 0; // Equatorial position
        globeMaterial.uniforms.sunPosition.value.set(testSunLng, testSunLat);
        // console.log(`☀️ Using fallback test sun position: lng=${testSunLng}°, lat=${testSunLat}° (should show clear day/night)`);
      }
    }
  }, [sunPosition, globeMaterial]);

  // Handle globe rotation with throttled shader updates
  const lastShaderUpdateRef = useRef<number>(0);
  const handleGlobeRotation = useCallback((coords: { lng: number; lat: number }) => {
    if (globeMaterial && coords) {
      globeMaterial.uniforms.globeRotation.value.set(coords.lng, coords.lat);
      // console.log(`🌍 Globe rotation updated: lng=${coords.lng.toFixed(1)}°, lat=${coords.lat.toFixed(1)}°`);
      
      // Throttle shader updates to ~20fps to reduce GPU load
      const now = Date.now();
      if (now - lastShaderUpdateRef.current >= 50) {
        globeMaterial.needsUpdate = true;
        lastShaderUpdateRef.current = now;
      }
    } else {
      // console.log('⚠️ Globe rotation update skipped:', { 
      //   hasMaterial: !!globeMaterial, 
      //   hasCoords: !!coords,
      //   coords 
      // });
    }
  }, [globeMaterial]);

  // Memoize satellite objects to prevent unnecessary re-renders affecting paths
  const satelliteObjectsMemo = useMemo(() => {
    return satellites
      .filter(sat => 
        sat && 
        sat.position && 
        sat.position.lat !== undefined && 
        sat.position.lng !== undefined && 
        sat.visible !== false // Only filter out satellites explicitly marked as not visible
      )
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
    if (!showPaths) return [];
    
    return orbitalPaths
      .filter(path => {
        // Filter out paths for satellites that have valid coordinates
        if (!path || !path.coords || !Array.isArray(path.coords) || path.coords.length <= 10) {
          return false;
        }
        
        // Filter out paths for satellites that are explicitly hidden
        const satellite = satellites.find(sat => sat.name === path.name);
        return satellite?.visible !== false;
      })
      .map(path => ({
        name: path.name,
        coords: path.coords.map(coord => ({
          lat: coord[0],
          lng: coord[1],
          alt: coord[2] // Use the actual altitude from TLE calculations
        })),
        color: path.color || '#ffffff'
      }));
  }, [orbitalPaths, showPaths, satellites]);

  // Initialize globe and orbit controls
  useEffect(() => {
    if (globeRef.current && !isGlobeReady) {
      // console.log('🌍 Globe ready, initializing orbit controls...');
      
      // Wait a bit for globe to fully initialize
      const tryInitializeControls = (attempt = 1) => {
        // console.log(`🔄 Attempting to initialize controls (attempt ${attempt})`);
        const controls = globeRef.current?.controls();
        // console.log('🎮 Controls object:', controls);
        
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
            // console.log('🎮 User interaction started - pausing follow mode');
            userInteractingRef.current = true;
            lastUserInteractionRef.current = Date.now();
            // Start the interaction timeout check
            if (scheduleInteractionCheckRef.current) {
              scheduleInteractionCheckRef.current();
            }
          };
          
          const onControlsEnd = () => {
            // console.log('🎮 User interaction ended');
            lastUserInteractionRef.current = Date.now();
            // Don't immediately set userInteractingRef to false - let the timeout handle it
          };
          
          controls.addEventListener('start', onControlsStart);
          controls.addEventListener('end', onControlsEnd);
          
          // console.log('✅ Orbit controls initialized with interaction detection');
          setIsGlobeReady(true);
          // console.log('🎯 Globe ready state set to true');
        } else {
          // console.log(`❌ Controls not available on attempt ${attempt}`);
          if (attempt < 5) {
            setTimeout(() => tryInitializeControls(attempt + 1), 1000);
          } else {
            // console.log('❌ Failed to initialize controls after 5 attempts, setting ready anyway');
            setIsGlobeReady(true);
          }
        }
      };
      
      // Start trying to initialize controls immediately, then with delays
      tryInitializeControls();
    }
  }, [isGlobeReady]); // Remove globeRef.current from dependencies since it's not stable

  // Handle user interaction timeout - resumes following after inactivity (optimized)
  const scheduleInteractionCheckRef = useRef<() => void>();
  useEffect(() => {
    // Only run timeout check if user is actually interacting
    let timeoutId: NodeJS.Timeout;
    
    const scheduleCheck = () => {
      if (userInteractingRef.current) {
        timeoutId = setTimeout(() => {
          if (Date.now() - lastUserInteractionRef.current >= 3000) {
            // console.log('🎮 Resuming follow mode after inactivity');
            userInteractingRef.current = false;
          } else {
            scheduleCheck(); // Reschedule if still within timeout period
          }
        }, 3000);
      }
    };
    
    scheduleInteractionCheckRef.current = scheduleCheck;

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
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
            
            // console.log(`🎯 Following ${currentSatellite.name}: lat=${newLat.toFixed(2)}, lng=${newLng.toFixed(2)}, alt=${newAlt.toFixed(2)}`);
            
          } catch (error) {
            console.warn('Follow mode update failed:', error);
          }
        }
      }
    }
  }, [isGlobeReady]);

  // Set up follow mode with optimized updates (single animation loop)
  useEffect(() => {
    if (!isGlobeReady) return;
    
    let animationId: number;
    
    if (isFollowing && selectedSatellite) {
      // console.log(`🎯 Starting follow mode for ${selectedSatellite.name}`);
      
      // Use only requestAnimationFrame for smooth 60fps updates
      const updateFollow = () => {
        updateFollowMode();
        if (followingRef.current && selectedSatelliteRef.current) {
          animationId = requestAnimationFrame(updateFollow);
        }
      };
      
      // Start the animation loop
      animationId = requestAnimationFrame(updateFollow);
      
    } else if (!isFollowing) {
      // console.log('🎯 Follow mode disabled');
    }

    return () => {
      if (animationId) {
        cancelAnimationFrame(animationId);
      }
    };
  }, [isFollowing, selectedSatellite, updateFollowMode, isGlobeReady]);

  // Custom satellite rendering function with optimized glow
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
    
    // Add pulsing glow effect for selected satellite (throttled)
    if (isSelected) {
      const glowGeometry = new THREE.SphereGeometry(4.0);
      const glowMaterial = new THREE.MeshBasicMaterial({
        color: d.color,
        transparent: true,
        opacity: 0.2
      });
      const glowMesh = new THREE.Mesh(glowGeometry, glowMaterial);
      
      // Throttled pulsing animation (30fps instead of 60fps)
      const startTime = Date.now();
      let lastAnimationTime = 0;
      const animate = () => {
        const now = Date.now();
        if (now - lastAnimationTime >= 33) { // ~30fps throttling
          const elapsed = now - startTime;
          const pulse = Math.sin(elapsed * 0.005) * 0.5 + 0.5;
          glowMaterial.opacity = 0.1 + pulse * 0.3;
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
  }, []);

  // Debugging info (now commented out)
  // console.log('🌍 Globe rendering - Satellites:', satelliteObjectsMemo.length, 'Dynamic Orbital Paths:', pathData.length);
  // console.log('📊 Following status:', {
  //   isFollowing: isFollowing,
  //   selectedSatellite: selectedSatellite?.name,
  //   userInteracting: userInteractingRef.current,
  //   globeReady: isGlobeReady
  // });

  return (
    <Globe
      ref={globeRef}
      width={window.innerWidth}
      height={window.innerHeight}
      backgroundImageUrl="/night-sky.png"
      globeOffset={[-300, 0]} // Offset globe to the left to center it in the available space
      
      // Use the custom day/night shader material
      {...(globeMaterial && { globeMaterial })}
      
      waitForGlobeReady={false}
      
      atmosphereColor="#4a9eff"
      atmosphereAltitude={0.15}
      
      // Update globe rotation in shader on zoom/pan and other interactions
      onZoom={handleGlobeRotation}
      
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
        // console.log('🌍 Globe initialization complete');
        
        // Debug: Check if our custom material is applied
        setTimeout(() => {
          if (globeRef.current) {
            const scene = globeRef.current.scene();
            // console.log('🔍 Checking globe material application...');
            
            scene?.traverse((child: any) => {
              if (child.type === 'Mesh' && child.geometry?.type === 'SphereGeometry') {
                // console.log('🌍 Found globe mesh:', {
                //   materialType: child.material?.type,
                //   isShaderMaterial: child.material?.type === 'ShaderMaterial',
                //   hasUniforms: !!(child.material?.uniforms),
                //   uniformKeys: child.material?.uniforms ? Object.keys(child.material.uniforms) : [],
                //   visible: child.visible
                // });
                
                // if (child.material?.type === 'ShaderMaterial') {
                //   console.log('✅ Shader material is applied to globe');
                //   console.log('🔍 Shader uniforms:', {
                //     sunPosition: child.material.uniforms.sunPosition?.value,
                //     globeRotation: child.material.uniforms.globeRotation?.value
                //   });
                // } else {
                //   console.log('⚠️ Globe is not using shader material, using:', child.material?.type);
                // }
              }
            });
            
            // Check for WebGL errors
            // const renderer = globeRef.current.renderer();
            // if (renderer && renderer.getContext) {
            //   // const gl = renderer.getContext();
            //   // const glError = gl.getError();
            //   // if (glError !== gl.NO_ERROR) {
            //   //   console.error('🚨 WebGL Error:', glError);
            //   // } else {
            //   //   console.log('✅ No WebGL errors detected');
            //   // }
            // }
          }
        }, 1000); // Wait a second for material to be applied
        
        // Force a re-render to trigger controls initialization
        if (!isGlobeReady) {
          setTimeout(() => {
            // console.log('🔄 Globe ready callback - attempting to initialize controls');
            const controls = globeRef.current?.controls();
            if (controls && !isGlobeReady) {
              // console.log('✅ Controls available via onGlobeReady callback');
              setIsGlobeReady(true);
              
              // Force an initial globe rotation update to ensure uniforms are set
              setTimeout(() => {
                const initialPov = globeRef.current?.pointOfView();
                if (initialPov) {
                  // console.log('🔄 Triggering initial globe rotation update with current POV:', initialPov);
                  handleGlobeRotation({ lng: initialPov.lng || 0, lat: initialPov.lat || 0 });
                }
              }, 500);
            }
          }, 100);
        }
      }}
    />
  );
};

// Memoize component to prevent unnecessary re-renders
export const GlobeVisualization = React.memo(GlobeVisualizationComponent); 