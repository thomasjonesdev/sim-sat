import React, { useRef, useEffect } from 'react';
import { Canvas, useFrame, useLoader } from '@react-three/fiber';
import { useGLTF, Stage, Grid, OrbitControls, Environment } from '@react-three/drei';
import * as THREE from 'three';
import type { SatelliteData } from '@sim-sat/shared';

interface SatelliteViewerPageProps {
  satellite: SatelliteData | null;
}

function SatelliteModel(props: any) {
  const modelRef = useRef<any>();
  
  // Load the model
  const { scene } = useGLTF('/sat.glb');
  
  // Extract satellite data from props
  const satellite = props.satellite;
  
  // Debug logging
  useEffect(() => {
    if (scene) {
      console.log('✅ Satellite model loaded successfully', scene);
      console.log('Model children:', scene.children);
      
      // Calculate and log model bounds
      const box = new THREE.Box3().setFromObject(scene);
      const size = box.getSize(new THREE.Vector3());
      console.log('Model size:', size);
      console.log('Model bounding box:', box);
      
      // Center the model and fix materials
      const boundingBox = new THREE.Box3().setFromObject(scene);
      const center = boundingBox.getCenter(new THREE.Vector3());
      scene.position.copy(center.multiplyScalar(-1)); // Center the model
      
      scene.traverse((child: any) => {
        if (child.isMesh) {
          console.log('Found mesh:', child.name);
          console.log('Geometry bounds:', child.geometry.boundingSphere);
          console.log('Material:', child.material);
          
          // Try to fix potential geometry issues
          if (child.geometry.attributes.position) {
            child.geometry.computeBoundingSphere();
            child.geometry.computeBoundingBox();
            child.geometry.computeVertexNormals();
          }
          
          // Override material to ensure visibility
          child.material = new THREE.MeshStandardMaterial({
            color: 0xe8e8e8, // Bright metallic for space visibility
            metalness: 0.9,
            roughness: 0.1,
            wireframe: false, // Solid material
            side: THREE.DoubleSide // Render both sides
          });
          
          console.log('✅ Applied new material to mesh:', child.name);
        }
      });
      
      console.log('🎯 Model centered and materials applied (scale: 1x)');
    }
  }, [scene]);
  
  // Apply live telemetry attitude data
  useFrame((state, delta) => {
    if (modelRef.current && satellite?.telemetry?.attitude) {
      const { roll, pitch, yaw } = satellite.telemetry.attitude;
      
      // Convert degrees to radians and apply to satellite
      modelRef.current.rotation.x = (pitch * Math.PI) / 180; // Pitch
      modelRef.current.rotation.y = (yaw * Math.PI) / 180;   // Yaw
      modelRef.current.rotation.z = (roll * Math.PI) / 180;  // Roll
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
      {/* Fallback visible sphere for debugging - centered
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[0.3, 32, 32]} />
        <meshStandardMaterial color="#ff0000" wireframe={false} />
      </mesh> */}
    </group>
  );
}

// Preload the model
useGLTF.preload('/sat.glb');

export const SatelliteViewerPage: React.FC<SatelliteViewerPageProps> = ({ satellite }) => {
  return (
    <div className="h-full w-full relative bg-main">
      {/* 3D Canvas */}
      <Canvas 
        shadows 
        camera={{ position: [0, 5, 20], fov: 45 }}
        className="w-full h-full three-canvas"
      >
        <fog attach="fog" args={['#000510', 70, 100]} />
        
        {/* Subtle ambient lighting for space */}
        <ambientLight intensity={0.1} />
        <directionalLight position={[10, 10, 5]} intensity={5} castShadow />
        
        {/* Satellite with live attitude telemetry */}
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
        {/* Top left info */}
        <div className="absolute top-6 left-6 text-white font-mono text-sm leading-relaxed">
          <div className="text-primary font-bold mb-2">SATELLITE VIEWER</div>
          {satellite ? (
            <>
              <div>Name: {satellite.name}</div>
              <div>Altitude: {((satellite.position?.alt ?? 0) * 6371).toFixed(0)} km</div>
              <div>Velocity: {(satellite.velocity?.magnitude ?? 0).toFixed(2)} km/s</div>
              
              {/* Live Attitude Telemetry */}
              <div className="mt-3 border-t border-primary/30 pt-2">
                <div className="text-primary font-bold text-xs mb-1">LIVE ATTITUDE</div>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <div className="text-muted-foreground">Roll</div>
                    <div className="text-yellow-400 font-mono">
                      {(satellite.telemetry?.attitude?.roll ?? 0).toFixed(1)}°
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Pitch</div>
                    <div className="text-green-400 font-mono">
                      {(satellite.telemetry?.attitude?.pitch ?? 0).toFixed(1)}°
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Yaw</div>
                    <div className="text-blue-400 font-mono">
                      {(satellite.telemetry?.attitude?.yaw ?? 0).toFixed(1)}°
                    </div>
                  </div>
                </div>
                <div className="mt-1">
                  <div className="text-muted-foreground text-xs">Rate</div>
                  <div className="text-red-400 font-mono text-xs">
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
        <div className="absolute bottom-6 right-6 text-white font-mono text-xs">
          {new Date().toLocaleString()}
        </div>
      </div>
    </div>
  );
}; 