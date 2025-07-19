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
  
//   useFrame((state, delta) => {
//     if (modelRef.current) {
//       // Gentle rotation
//       modelRef.current.rotation.y += delta * 0.2;
//     }
//   });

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

// Night sky background component
function NightSkyBackground() {
  const texture = useLoader(THREE.TextureLoader, '/night-sky.png');
  
  useEffect(() => {
    if (texture) {
      texture.mapping = THREE.EquirectangularReflectionMapping;
    }
  }, [texture]);
  
  return (
    <primitive attach="background" object={texture} />
  );
}

// Earth component with realistic day/night textures
function Earth() {
  const earthRef = useRef<THREE.Group>(null!);
  
  // Load Earth textures - same as globe visualization
  const dayTexture = useLoader(THREE.TextureLoader, '/earth-day.jpg');
  const nightTexture = useLoader(THREE.TextureLoader, '/earth-night.jpg');
  
//   useFrame((state, delta) => {
//     if (earthRef.current) {
//       earthRef.current.rotation.y += delta * 0.02; // Slow realistic rotation
//     }
//   });
  
  // For now, just use the day texture (could implement day/night shader later)
  useEffect(() => {
    if (dayTexture) {
      dayTexture.wrapS = THREE.RepeatWrapping;
      dayTexture.wrapT = THREE.RepeatWrapping;
    }
    if (nightTexture) {
      nightTexture.wrapS = THREE.RepeatWrapping;
      nightTexture.wrapT = THREE.RepeatWrapping;
    }
  }, [dayTexture, nightTexture]);
  
  return (
    <group ref={earthRef} position={[0, -60, 0]}>
      {/* Earth with realistic texture - much larger scale */}
      <mesh>
        <sphereGeometry args={[50, 64, 64]} />
        <meshStandardMaterial 
          map={dayTexture}
          roughness={0.8}
          metalness={0.1}
        />
      </mesh>
      
      {/* Earth atmosphere glow */}
      <mesh>
        <sphereGeometry args={[52, 32, 32]} />
        <meshStandardMaterial 
          color="#4a9eff"
          transparent
          opacity={0.1}
          side={THREE.BackSide}
        />
      </mesh>
    </group>
  );
}

// Preload the model
useGLTF.preload('/sat.glb');

export const SatelliteViewerPage: React.FC<SatelliteViewerPageProps> = ({ satellite }) => {
  return (
    <div className="h-full w-full relative bg-black">
      {/* 3D Canvas */}
      <Canvas 
        shadows 
        camera={{ position: [15, 5, 25], fov: 45 }}
        className="w-full h-full three-canvas"
      >
        {/* Night sky background matching globe visualization */}
        <NightSkyBackground />
        <fog attach="fog" args={['#000510', 100, 300]} />
        
        {/* Subtle ambient lighting for space */}
        <ambientLight intensity={0.7} />
        <directionalLight position={[10, 10, 5]} intensity={5} castShadow />
        
        {/* Satellite tilted to fly forward at realistic LEO altitude */}
        <SatelliteModel 
          rotation={[Math.PI * 0.1, 0, Math.PI * 0.15]} 
          position={[0, -5, 0]} 
        />
        
        {/* Earth representation */}
        <Earth />
        
                <OrbitControls 
          enableZoom={false}
          enablePan={false}
          enableRotate={true}
          makeDefault 
          minPolarAngle={0}
          maxPolarAngle={Math.PI}
          minDistance={20}
          maxDistance={200}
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
              <div className="mt-2 text-xs text-muted-foreground">
                Low Earth Orbit (LEO) • Use mouse to orbit • Scroll to zoom
              </div>
            </>
          ) : (
            <>
              <div className="text-muted-foreground">3D Satellite Model</div>
              <div className="text-xs text-muted-foreground mt-1">
                Altitude: ~400 km (LEO)
              </div>
              <div className="text-xs text-muted-foreground">
                Scale: Earth radius = 50 units
              </div>
            </>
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