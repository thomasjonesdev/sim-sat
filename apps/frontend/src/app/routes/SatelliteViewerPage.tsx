import React, { useRef, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useGLTF, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { SatelliteData } from '@sim-sat/shared';

interface SatelliteViewerPageProps {
  satellite: SatelliteData | null;
}

function SatelliteModel(props: any) {
  const modelRef = useRef<any>(null);
  
  // Load the model
  const { scene } = useGLTF('/sat.glb');
  
  // Extract satellite data from props
  const satellite = props.satellite;

  useEffect(() => {
  if (scene) {
    // Only center the model if needed
    const boundingBox = new THREE.Box3().setFromObject(scene);
    const center = boundingBox.getCenter(new THREE.Vector3());
    scene.position.copy(center.multiplyScalar(-1));
    
    scene.traverse((child: any) => {
      if (child.isMesh) {
        child.material = new THREE.MeshStandardMaterial({
          color: 0xe8e8e8,
          metalness: 0.9,
          roughness: 0.1,
          side: THREE.DoubleSide
        });
      }
    });
  }
}, [scene]);
  
  // Telemetry attitude motion (throttled to 20fps to reduce load)
  const lastAttitudeUpdateRef = useRef<number>(0);
  const lastAttitudeRef = useRef<{ roll: number; pitch: number; yaw: number } | null>(null);
  
  useFrame(() => {
    if (modelRef.current && satellite?.telemetry?.attitude) {
      const { roll, pitch, yaw } = satellite.telemetry.attitude;
      const now = Date.now();
      
      // Check if attitude actually changed significantly and throttle updates
      const hasSignificantChange = !lastAttitudeRef.current || 
        Math.abs(roll - lastAttitudeRef.current.roll) > 1 ||
        Math.abs(pitch - lastAttitudeRef.current.pitch) > 1 ||
        Math.abs(yaw - lastAttitudeRef.current.yaw) > 1;
      
      if (hasSignificantChange && now - lastAttitudeUpdateRef.current >= 50) { // 20fps throttling
        // Degrees to radians conversion
        modelRef.current.rotation.x = (pitch * Math.PI) / 180; // Pitch
        modelRef.current.rotation.y = (yaw * Math.PI) / 180;   // Yaw
        modelRef.current.rotation.z = (roll * Math.PI) / 180;  // Roll
        
        lastAttitudeUpdateRef.current = now;
        lastAttitudeRef.current = { roll, pitch, yaw };
      }
    }
  });

  if (!scene) {
    console.log('Model not yet loaded...');
    return null;
  }

  return (
    <group ref={modelRef} {...props}>
      <primitive 
        object={scene} 
        scale={[.5, .5, .5]}
        position={[0, 0, 0]}
      />
    </group>
  );
}

useGLTF.preload('/sat.glb');

export const SatelliteViewerPage: React.FC<SatelliteViewerPageProps> = ({ satellite }) => {
  return (
    <div className="h-full w-full relative bg-main">
      <Canvas 
        shadows 
        camera={{ position: [0, 5, 20], fov: 45 }}
        className="w-full h-full three-canvas"
      >
        <fog attach="fog" args={['#000510', 70, 100]} />
        
        <ambientLight intensity={0.1} />
        <directionalLight position={[10, 10, 5]} intensity={5} castShadow />
        
        <SatelliteModel satellite={satellite} />
        <OrbitControls 
          enableZoom={true}
          enablePan={true}
          enableRotate={true}
          makeDefault 
          minPolarAngle={0}
          maxPolarAngle={Math.PI}
          minDistance={8}
          maxDistance={100}
        />
      </Canvas>

      {/* Overlay UI */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none z-10">
        {/* Top left information */}
        <div className="absolute top-6 left-6 text-white font-mono text-sm leading-relaxed">
          <div className="text-primary font-bold mb-2">SATELLITE VIEWER</div>
          {satellite ? (
            <>
              <div>Name: {satellite.name}</div>
              <div>Altitude: {((satellite.position?.alt ?? 0) * 6371).toFixed(0)} km</div>
              <div>Velocity: {(satellite.velocity?.magnitude ?? 0).toFixed(2)} km/s</div>
              
              {/* Attitude */}
              <div className="mt-3 border-t border-primary/30 pt-2">
                <div className="text-primary font-bold text-xs mb-1">LIVE ATTITUDE</div>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <div className="text-muted-foreground">Roll</div>
                    <div className="font-mono">
                      {(satellite.telemetry?.attitude?.roll ?? 0).toFixed(1)}°
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Pitch</div>
                    <div className="font-mono">
                      {(satellite.telemetry?.attitude?.pitch ?? 0).toFixed(1)}°
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Yaw</div>
                    <div className="font-mono">
                      {(satellite.telemetry?.attitude?.yaw ?? 0).toFixed(1)}°
                    </div>
                  </div>
                </div>
                <div className="mt-1">
                  <div className="text-muted-foreground text-xs">Rate</div>
                  <div className="font-mono text-xs">
                    {(satellite.telemetry?.attitude?.rate ?? 0).toFixed(3)}°/s
                  </div>
                </div>
              </div>
              
              <div className="mt-2 text-xs text-muted-foreground">
                Use mouse to orbit • Scroll to zoom
              </div>
            </>
          ) : (
            <div className="text-muted-foreground">No satellite selected</div>
          )}
        </div>

        {/* Bottom right timestamp */}
        <div className="absolute bottom-6 right-6 text-gray-400 font-mono text-xs">
          {new Date().toLocaleString()}
        </div>
      </div>
    </div>
  );
}; 