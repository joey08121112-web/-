import React, { useRef, useState } from 'react';
import { useHandTracking } from './hooks/useHandTracking';
import { EarthHologram } from './components/EarthHologram';
import { CyberHUD } from './components/CyberHUD';

export default function App() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [activeContinent, setActiveContinent] = useState("SCANNING...");

  const { loading, results } = useHandTracking(videoRef, canvasRef);

  return (
    <div className="relative w-screen h-screen bg-black overflow-hidden select-none">
      {/* Background Webcam Layer */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className="absolute inset-0 w-full h-full object-cover transform -scale-x-100 filter brightness-50 contrast-125 saturate-150"
        style={{ zIndex: 0 }}
      />
      
      {/* 2D Hand Skeleton Overlay Layer */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
        style={{ zIndex: 1 }}
      />

      {/* Loading Screen */}
      {loading && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black text-cyan-500 flex-col gap-4">
           <div className="w-16 h-16 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
           <h2 className="text-xl font-mono tracking-widest animate-pulse">INITIALIZING J.A.R.V.I.S PROTOCOL...</h2>
           <p className="text-sm text-cyan-700">Loading Neural Network Modules (MediaPipe)</p>
        </div>
      )}

      {/* 3D Earth Layer (Left Side) */}
      {!loading && (
        <EarthHologram 
            handResults={results} 
            onContinentChange={setActiveContinent}
        />
      )}

      {/* HUD & Interface Layer */}
      {!loading && (
        <CyberHUD 
            handResults={results}
            activeContinent={activeContinent}
        />
      )}

      {/* Grid Overlay for aesthetic */}
      <div 
        className="absolute inset-0 pointer-events-none opacity-20"
        style={{
            backgroundImage: `linear-gradient(rgba(0, 255, 255, 0.1) 1px, transparent 1px),
            linear-gradient(90deg, rgba(0, 255, 255, 0.1) 1px, transparent 1px)`,
            backgroundSize: '40px 40px',
            zIndex: 2
        }}
      />
      
      {/* Webcam initializer script */}
      <CameraInitializer videoRef={videoRef} />
    </div>
  );
}

// Helper component to initialize camera
const CameraInitializer: React.FC<{ videoRef: React.RefObject<HTMLVideoElement> }> = ({ videoRef }) => {
    React.useEffect(() => {
        const startCamera = async () => {
            if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
                try {
                    const stream = await navigator.mediaDevices.getUserMedia({
                        video: {
                            width: { ideal: 1280 },
                            height: { ideal: 720 },
                            facingMode: "user"
                        }
                    });
                    if (videoRef.current) {
                        videoRef.current.srcObject = stream;
                    }
                } catch (err) {
                    console.error("Error accessing camera:", err);
                    alert("Camera access required for JARVIS interface.");
                }
            }
        };
        startCamera();
    }, [videoRef]);
    return null;
};
