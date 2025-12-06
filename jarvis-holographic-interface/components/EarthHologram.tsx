import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { TextureLoader, AdditiveBlending, BackSide } from 'three';
import { HandResults } from '../types';
import * as THREE from 'three';

// Constants for continents mapping based on Y rotation (in radians)
const CONTINENTS = [
  { name: 'AFRICA', min: 4.0, max: 5.5 },
  { name: 'EUROPE', min: 4.5, max: 5.0 }, // Overlap logic handled by specific ranges
  { name: 'ASIA', min: 1.5, max: 4.0 },
  { name: 'PACIFIC OCEAN', min: -1.0, max: 1.5 },
  { name: 'AMERICAS', min: -3.0, max: -1.0 },
  // Wrap around check needed for Atlantic
];

interface EarthProps {
  handResults: HandResults | null;
  onContinentChange: (continent: string) => void;
}

const EarthMesh: React.FC<{ handResults: HandResults | null, onContinentChange: (c: string) => void }> = ({ handResults, onContinentChange }) => {
  const earthRef = useRef<THREE.Group>(null);
  const targetRotation = useRef({ x: 0, y: 0 });
  const targetScale = useRef(1.2);

  // Load textures directly
  const [colorMap, cloudsMap] = useMemo(() => {
    const loader = new TextureLoader();
    return [
      loader.load('https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_atmos_2048.jpg'),
      loader.load('https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_clouds_1024.png')
    ];
  }, []);

  useFrame((state, delta) => {
    if (!earthRef.current) return;

    let interacting = false;

    // Interaction Logic
    if (handResults && handResults.landmarks.length > 0) {
      // Find LEFT hand for Earth control
      const leftHandIndex = handResults.handedness.findIndex(h => h.categoryName === 'Left');
      
      if (leftHandIndex !== -1) {
        const landmarks = handResults.landmarks[leftHandIndex];
        
        // Use Palm Center (approximate with index 0 - wrist and 9 - middle finger mcp)
        const wrist = landmarks[0];
        const middle = landmarks[9];
        const cx = (wrist.x + middle.x) / 2;
        const cy = (wrist.y + middle.y) / 2;

        // Map X (1..0 due to mirror) to Rotation Y
        // Video is mirrored. x=1 is Left side of screen, x=0 is Right side.
        // We want x=1 (Left) to map to a certain rotation.
        targetRotation.current.y = (cx - 0.5) * Math.PI * 4; // Range -2PI to 2PI
        targetRotation.current.x = (cy - 0.5) * Math.PI;

        // Pinch Detection for Scale (Thumb Tip 4 and Index Tip 8)
        const thumb = landmarks[4];
        const index = landmarks[8];
        const dist = Math.sqrt(Math.pow(thumb.x - index.x, 2) + Math.pow(thumb.y - index.y, 2));
        
        // dist typically 0.02 (closed) to 0.2 (open)
        // Map to scale 0.8 to 2.0
        const newScale = Math.min(Math.max(dist * 8, 0.8), 2.5);
        targetScale.current = newScale;

        interacting = true;
      }
    }

    if (!interacting) {
       // Auto rotation
       earthRef.current.rotation.y += delta * 0.1;
    } else {
       // Smooth lerp to target
       earthRef.current.rotation.y += (targetRotation.current.y - earthRef.current.rotation.y) * 0.1;
       earthRef.current.rotation.x += (targetRotation.current.x - earthRef.current.rotation.x) * 0.1;
       const currentScale = earthRef.current.scale.x;
       const nextScale = currentScale + (targetScale.current - currentScale) * 0.1;
       earthRef.current.scale.set(nextScale, nextScale, nextScale);
    }

    // Determine Continent
    const rotY = earthRef.current.rotation.y % (Math.PI * 2);
    // Normalize to -PI to PI
    const normalizedRot = rotY > Math.PI ? rotY - Math.PI * 2 : (rotY < -Math.PI ? rotY + Math.PI * 2 : rotY);
    
    // Very rough estimation based on texture wrapping
    // Texture usually starts at -180 deg (International Date Line) or 0 deg (Greenwich)
    // Assuming standard equirectangular projection centered on Greenwich
    // We need to inverse the rotation to find what is "facing" the camera (z-axis)
    // Earth rotates around Y. 
    
    // Let's use a simpler heuristic for the demo visuals
    // This is pseudo-data for the effect
    let continent = "ATLANTIC OCEAN";
    const absRot = Math.abs(normalizedRot);
    
    if (absRot < 0.5) continent = "AFRICA/EUROPE";
    else if (normalizedRot > 0.5 && normalizedRot < 2.5) continent = "ASIA";
    else if (normalizedRot > 2.5 || normalizedRot < -2.5) continent = "PACIFIC OCEAN";
    else if (normalizedRot < -0.5 && normalizedRot > -2.5) continent = "AMERICAS";
    
    onContinentChange(continent);
  });

  return (
    <group ref={earthRef}>
      {/* Core Earth */}
      <mesh>
        <sphereGeometry args={[1, 64, 64]} />
        <meshStandardMaterial 
            map={colorMap} 
            emissiveMap={colorMap}
            emissive={new THREE.Color(0x004444)}
            emissiveIntensity={0.5}
            metalness={0.8}
            roughness={0.2}
        />
      </mesh>
      
      {/* Atmosphere Glow */}
      <mesh scale={[1.05, 1.05, 1.05]}>
        <sphereGeometry args={[1, 64, 64]} />
        <meshBasicMaterial 
            color={0x00ffff} 
            transparent 
            opacity={0.15} 
            blending={AdditiveBlending} 
            side={BackSide}
        />
      </mesh>

      {/* Cloud Layer */}
      <mesh scale={[1.01, 1.01, 1.01]}>
        <sphereGeometry args={[1, 64, 64]} />
        <meshStandardMaterial
            map={cloudsMap}
            transparent
            opacity={0.4}
            blending={AdditiveBlending}
        />
      </mesh>

      {/* Holographic Wireframe Shell */}
      <mesh scale={[1.2, 1.2, 1.2]}>
        <sphereGeometry args={[1, 16, 16]} />
        <meshBasicMaterial 
            color={0x00ffff} 
            wireframe 
            transparent 
            opacity={0.1} 
        />
      </mesh>

      {/* Equatorial Ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.4, 1.5, 64]} />
        <meshBasicMaterial 
            color={0x00ffff} 
            transparent 
            opacity={0.3} 
            side={THREE.DoubleSide} 
            blending={AdditiveBlending}
        />
      </mesh>
    </group>
  );
};

export const EarthHologram: React.FC<EarthProps> = (props) => {
  return (
    <div className="absolute top-0 bottom-0 left-0 w-1/2 z-10 pointer-events-none">
      <Canvas camera={{ position: [0, 0, 4], fov: 45 }} gl={{ alpha: true, antialias: true }}>
        <ambientLight intensity={0.5} />
        <pointLight position={[10, 10, 10]} intensity={2} color="#00ffff" />
        <pointLight position={[-10, -5, -10]} intensity={1} color="#ff00ff" />
        <EarthMesh {...props} />
      </Canvas>
    </div>
  );
};
