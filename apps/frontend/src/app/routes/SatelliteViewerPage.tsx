import React, { useRef, useEffect, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useGLTF, OrbitControls, Line } from '@react-three/drei';
import * as THREE from 'three';
import { Button } from '@/components/ui/button';
import { IconRefresh } from '@tabler/icons-react';
import type { SatelliteData } from '@sim-sat/shared';

interface SatelliteViewerPageProps {
  satellite: SatelliteData | null;
}

// Attitude reference axes component
function AttitudeAxes({ 
  attitude, 
  baselineAttitude, 
  showRelativeAttitude 
}: { 
  attitude: { roll: number; pitch: number; yaw: number };
  baselineAttitude?: { roll: number; pitch: number; yaw: number } | null;
  showRelativeAttitude: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  
  useFrame(() => {
    if (groupRef.current) {
      let { roll, pitch, yaw } = attitude;
      
      // Calculate relative attitude if baseline is set and relative mode is enabled
      if (showRelativeAttitude && baselineAttitude) {
        roll = roll - baselineAttitude.roll;
        pitch = pitch - baselineAttitude.pitch;
        yaw = yaw - baselineAttitude.yaw;
      }
      
      // Apply attitude rotations to the axes
      groupRef.current.rotation.x = (pitch * Math.PI) / 180;
      groupRef.current.rotation.y = (yaw * Math.PI) / 180;
      groupRef.current.rotation.z = (roll * Math.PI) / 180;
    }
  });

  const xAxisPoints: [number, number, number][] = [[-3, 0, 0], [3, 0, 0]]; // Red X-axis
  const yAxisPoints: [number, number, number][] = [[0, -3, 0], [0, 3, 0]]; // Green Y-axis  
  const zAxisPoints: [number, number, number][] = [[0, 0, -3], [0, 0, 3]]; // Blue Z-axis

  return (
    <group ref={groupRef} position={[0, 0, 0]}>
      <Line points={xAxisPoints} color="red" lineWidth={2} />
      <Line points={yAxisPoints} color="green" lineWidth={2} />
      <Line points={zAxisPoints} color="blue" lineWidth={2} />
    </group>
  );
}

function SatelliteModel(props: any) {
  const modelRef = useRef<any>(null);
  const [material, setMaterial] = useState<THREE.MeshStandardMaterial | null>(null);
  
  // Extract satellite data from props
  const satellite = props.satellite;
  const baselineAttitude = props.baselineAttitude;
  const showRelativeAttitude = props.showRelativeAttitude;
  
  // Determine which model to load based on satellite type
  const isStarlink = satellite?.name?.includes('STARLINK');
  const isISS = satellite?.name?.includes('ISS');
  const modelPath = isISS ? '/iss.glb' : isStarlink ? '/starlink.glb' : '/sat.glb';
  
  // Load the appropriate model
  const { scene } = useGLTF(modelPath);
  
  useEffect(() => {
    if (scene) {
      // Center the model based on its type
      const boundingBox = new THREE.Box3().setFromObject(scene);
      const center = boundingBox.getCenter(new THREE.Vector3());
      
      // Apply different centering logic for Starlink models
      if (isStarlink) {
        // Starlink models may need different centering
        scene.position.copy(center.multiplyScalar(-1));
        // Additional adjustment for Starlink if needed
        scene.position.y -= 1; // Adjust this value as needed
      } else {
        // Standard centering for ISS and default models
        scene.position.copy(center.multiplyScalar(-1));
      }
      
      // Create enhanced material with better lighting response
      const enhancedMaterial = new THREE.MeshStandardMaterial({
        color: 0xe8e8e8,
        metalness: 0.7,
        roughness: 0.3,
        side: THREE.DoubleSide,
        envMapIntensity: 1.0,
      });
      
      scene.traverse((child: any) => {
        if (child.isMesh) {
          child.material = enhancedMaterial;
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });
      
      setMaterial(enhancedMaterial);
    }
  }, [scene, isStarlink]);
  
  // Real-time attitude updates with amplification for visibility
  useFrame(() => {
    if (modelRef.current && satellite?.telemetry?.attitude) {
      let { roll, pitch, yaw } = satellite.telemetry.attitude;
      
      // Calculate relative attitude if baseline is set and relative mode is enabled
      if (showRelativeAttitude && baselineAttitude) {
        roll = roll - baselineAttitude.roll;
        pitch = pitch - baselineAttitude.pitch;
        yaw = yaw - baselineAttitude.yaw;
      }
      
      // Apply rotations directly without throttling for maximum reactivity
      // Amplify small changes by 2x to make them more visible
      const amplification = 2.0;
      
      modelRef.current.rotation.x = (pitch * amplification * Math.PI) / 180; // Pitch
      modelRef.current.rotation.y = (yaw * amplification * Math.PI) / 180;   // Yaw
      modelRef.current.rotation.z = (roll * amplification * Math.PI) / 180;  // Roll
      
      // Add subtle color variation based on angular rate
      if (material && satellite.telemetry.attitude.rate) {
        const rate = satellite.telemetry.attitude.rate;
        const intensity = Math.min(rate / 5.0, 1.0); // Normalize to 0-1
        
        // Shift color slightly based on rotation rate
        const baseColor = new THREE.Color(0xe8e8e8);
        const activeColor = new THREE.Color(0x70c0ff); // Light blue when rotating
        material.color.lerpColors(baseColor, activeColor, intensity);
      }
    }
  });

  if (!scene) {
    return null;
  }

  return (
    <group ref={modelRef} {...props}>
      <primitive 
        object={scene} 
        scale={[0.8, 0.8, 0.8]}
        position={[0, 0, 0]}
      />
    </group>
  );
}

// Preload all models at the bottom of the file
useGLTF.preload('/sat.glb');
useGLTF.preload('/starlink.glb');
useGLTF.preload('/iss.glb');

export const SatelliteViewerPage: React.FC<SatelliteViewerPageProps> = ({ satellite }) => {
  // State for attitude baseline and relative display mode
  const [baselineAttitude, setBaselineAttitude] = useState<{ roll: number; pitch: number; yaw: number } | null>(null);
  const [showRelativeAttitude, setShowRelativeAttitude] = useState(false);
  
  // Function to reset/set baseline attitude
  const handleResetOrientation = () => {
    if (satellite?.telemetry?.attitude) {
      setBaselineAttitude({
        roll: satellite.telemetry.attitude.roll,
        pitch: satellite.telemetry.attitude.pitch,
        yaw: satellite.telemetry.attitude.yaw
      });
      setShowRelativeAttitude(true);
    }
  };
  
  // Function to show absolute attitude
  const handleShowAbsolute = () => {
    setShowRelativeAttitude(false);
    setBaselineAttitude(null);
  };

  return (
    <div className="h-full w-full relative bg-main">
      <Canvas 
        shadows 
        camera={{ position: [0, 8, 25], fov: 50 }}
        className="w-full h-full three-canvas"
      >
        {/* Enhanced lighting setup */}
        <fog attach="fog" args={['#000510', 50, 150]} />
        
        {/* Ambient lighting for overall illumination */}
        <ambientLight intensity={0.3} />
        
        {/* Key light - main illumination */}
        <directionalLight 
          position={[10, 10, 5]} 
          intensity={1.5} 
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-camera-far={50}
          shadow-camera-left={-10}
          shadow-camera-right={10}
          shadow-camera-top={10}
          shadow-camera-bottom={-10}
        />
        
        {/* Fill light - softer secondary illumination */}
        <directionalLight 
          position={[-5, 5, 10]} 
          intensity={0.8} 
          color="#b0c4de"
        />
        
        {/* Rim light - edge highlighting */}
        <directionalLight 
          position={[0, -10, -10]} 
          intensity={0.6} 
          color="#4169e1"
        />
        
        {/* Point light for additional depth */}
        <pointLight 
          position={[0, 15, 15]} 
          intensity={0.8} 
          color="#ffffff" 
          distance={100}
          decay={2}
        />

        <SatelliteModel 
          satellite={satellite} 
          baselineAttitude={baselineAttitude}
          showRelativeAttitude={showRelativeAttitude}
        />
        
        {/* Show attitude reference axes when satellite is selected */}
        {satellite?.telemetry?.attitude && (
          <AttitudeAxes 
            attitude={satellite.telemetry.attitude}
            baselineAttitude={baselineAttitude}
            showRelativeAttitude={showRelativeAttitude}
          />
        )}
        
        <OrbitControls 
          enableZoom={true}
          enablePan={true}
          enableRotate={true}
          makeDefault 
          minPolarAngle={0}
          maxPolarAngle={Math.PI}
          minDistance={5}
          maxDistance={80}
          dampingFactor={0.05}
          enableDamping
        />
      </Canvas>

      {/* Enhanced overlay UI */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none z-10">
        {/* Top left information */}
        <div className="absolute top-6 left-6 text-white font-mono text-sm leading-relaxed bg-black/20 backdrop-blur-sm rounded-lg p-4">
          <div className="text-text-active font-bold mb-2">SATELLITE VIEWER</div>
          {satellite ? (
            <>
              <div>Name: <span className="text-primary">{satellite.name}</span></div>
              <div>Altitude: <span className="text-primary">{((satellite.position?.alt ?? 0) * 6371).toFixed(0)} km</span></div>
              <div>Velocity: <span className="text-primary">{((satellite.velocity?.magnitude ?? 0) / 1000).toFixed(2)} km/s</span></div>
              
              {/* Enhanced Attitude Display */}
              <div className="mt-3 border-t border-primary/30 pt-2">
                  <div className="flex items-center justify-between mb-2">
                   <div className="text-text-active font-bold text-xs">
                     {showRelativeAttitude ? 'RELATIVE ATTITUDE (2x Amplified)' : 'LIVE ATTITUDE (2x Amplified)'}
                   </div>
                   <div className="flex space-x-1">
                     {!showRelativeAttitude ? (
                       <Button
                         variant="ghost"
                         size="sm"
                         onClick={handleResetOrientation}
                         className="h-5 w-5 p-0 pointer-events-auto text-xs text-primary hover:text-primary-foreground"
                         title="Reset to current orientation"
                       >
                         <IconRefresh size={10} />
                       </Button>
                     ) : (
                       <Button
                         variant="ghost"
                         size="sm"
                         onClick={handleShowAbsolute}
                         className="h-5 w-5 p-0 pointer-events-auto text-xs text-muted-foreground hover:text-foreground"
                         title="Show absolute attitude"
                       >
                         <IconRefresh size={10} />
                       </Button>
                     )}
                   </div>
                 </div>
                                 <div className="grid grid-cols-3 gap-3 text-xs">
                   <div className="bg-red-900/20 rounded p-1">
                     <div className="text-red-400">Roll (Z)</div>
                     <div className="font-mono text-white">
                       {(() => {
                         const roll = satellite.telemetry?.attitude?.roll ?? 0;
                         const displayRoll = showRelativeAttitude && baselineAttitude 
                           ? roll - baselineAttitude.roll 
                           : roll;
                         return displayRoll.toFixed(2);
                       })()}°
                     </div>
                   </div>
                   <div className="bg-green-900/20 rounded p-1">
                     <div className="text-green-400">Pitch (X)</div>
                     <div className="font-mono text-white">
                       {(() => {
                         const pitch = satellite.telemetry?.attitude?.pitch ?? 0;
                         const displayPitch = showRelativeAttitude && baselineAttitude 
                           ? pitch - baselineAttitude.pitch 
                           : pitch;
                         return displayPitch.toFixed(2);
                       })()}°
                     </div>
                   </div>
                   <div className="bg-blue-900/20 rounded p-1">
                     <div className="text-blue-400">Yaw (Y)</div>
                     <div className="font-mono text-white">
                       {(() => {
                         const yaw = satellite.telemetry?.attitude?.yaw ?? 0;
                         const displayYaw = showRelativeAttitude && baselineAttitude 
                           ? yaw - baselineAttitude.yaw 
                           : yaw;
                         return displayYaw.toFixed(2);
                       })()}°
                     </div>
                   </div>
                 </div>
                <div className="mt-2 bg-gray-700/20 rounded p-1">
                  <div className="text-text-active text-xs">Angular Rate</div>
                  <div className="font-mono text-white text-xs">
                    {(satellite.telemetry?.attitude?.rate ?? 0).toFixed(4)}°/s
                  </div>
                </div>
                
                {/* Visual rate indicator */}
                
              </div>
              
              <div className="mt-3 text-xs text-muted-foreground">
                Mouse: Orbit • Scroll: Zoom • Drag: Pan
              </div>
            </>
          ) : (
            <div className="text-muted-foreground">No satellite selected</div>
          )}
        </div>

        {/* Attitude rate indicator in top right */}
        {satellite?.telemetry?.attitude && (
          <div className="absolute top-6 right-6 text-white font-mono text-xs bg-black/20 backdrop-blur-sm rounded-lg p-3">
            <div className="text-primary font-bold mb-1">ROTATION RATE</div>
            <div className="text-2xl font-bold">
              {(satellite.telemetry.attitude.rate).toFixed(3)}°/s
            </div>
            <div className={`text-xs ${
              satellite.telemetry.attitude.rate > 1.0 ? 'text-red-400' : 
              satellite.telemetry.attitude.rate > 0.5 ? 'text-yellow-400' : 'text-green-400'
            }`}>
              {satellite.telemetry.attitude.rate > 1.0 ? 'HIGH ACTIVITY' : 
               satellite.telemetry.attitude.rate > 0.5 ? 'MODERATE' : 'STABLE'}
            </div>
          </div>
        )}

        {/* Bottom timestamp */}
        <div className="absolute bottom-6 right-6 text-gray-400 font-mono text-xs bg-black/20 backdrop-blur-sm rounded px-2 py-1">
          {new Date().toLocaleString()}
        </div>
      </div>
    </div>
  );
}; 