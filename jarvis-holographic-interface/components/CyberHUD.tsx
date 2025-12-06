import React, { useEffect, useState, useRef } from 'react';
import { Clock, Activity, Shield, Wifi, Globe, Crosshair } from 'lucide-react';
import { HandResults } from '../types';

interface CyberHUDProps {
  handResults: HandResults | null;
  activeContinent: string;
}

export const CyberHUD: React.FC<CyberHUDProps> = ({ handResults, activeContinent }) => {
  const [time, setTime] = useState(new Date());
  const [hexStream, setHexStream] = useState<string[]>([]);
  const panelRef = useRef<HTMLDivElement>(null);
  
  // Panel Drag State
  const panelPos = useRef({ x: window.innerWidth - 350, y: 150 });
  const isDragging = useRef(false);

  // Clock
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Hex Stream
  useEffect(() => {
    const interval = setInterval(() => {
      const hex = Math.random().toString(16).substring(2, 10).toUpperCase();
      setHexStream(prev => [hex, ...prev.slice(0, 15)]);
    }, 100);
    return () => clearInterval(interval);
  }, []);

  // Drag Logic for Right Hand
  useEffect(() => {
    if (!handResults || !panelRef.current) return;

    const rightHandIndex = handResults.handedness.findIndex(h => h.categoryName === 'Right');
    
    if (rightHandIndex !== -1) {
        const landmarks = handResults.landmarks[rightHandIndex];
        const thumb = landmarks[4];
        const index = landmarks[8];
        
        // Calculate distance for pinch
        const dist = Math.sqrt(Math.pow(thumb.x - index.x, 2) + Math.pow(thumb.y - index.y, 2));
        
        // In mirrored video: x=0 is Right edge, x=1 is Left edge.
        // Screen Coordinates: x=0 is Left edge.
        // We need to invert X.
        const screenX = (1 - index.x) * window.innerWidth;
        const screenY = index.y * window.innerHeight;

        if (dist < 0.05) { // Threshold for pinch
            if (!isDragging.current) {
                // Check if near panel to start drag? For this demo, global grab if pinched.
                isDragging.current = true;
            }
            // Update position
            panelPos.current = { x: screenX - 150, y: screenY - 50 }; // Offset to center on finger
            
            panelRef.current.style.transform = `translate(${panelPos.current.x}px, ${panelPos.current.y}px)`;
            panelRef.current.style.borderColor = '#ffffff';
        } else {
            isDragging.current = false;
            panelRef.current.style.borderColor = 'rgba(6, 182, 212, 0.5)';
        }
    }
  }, [handResults]);

  // Initial Panel Position
  useEffect(() => {
      if(panelRef.current) {
        panelRef.current.style.transform = `translate(${panelPos.current.x}px, ${panelPos.current.y}px)`;
      }
  }, []);

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden text-cyan-500 font-mono">
      
      {/* Top Left Status */}
      <div className="absolute top-8 left-8 flex flex-col gap-4">
        <div className="border border-cyan-500/50 bg-black/40 p-4 rounded backdrop-blur-sm w-64">
            <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold tracking-widest">SYSTEM STATUS</span>
                <span className="h-2 w-2 bg-green-500 rounded-full animate-pulse"></span>
            </div>
            <div className="space-y-2">
                <div className="flex justify-between text-xs">
                    <span>CPU</span>
                    <div className="w-24 h-2 bg-cyan-900 mt-1"><div className="h-full bg-cyan-400 w-[85%] animate-pulse"></div></div>
                </div>
                <div className="flex justify-between text-xs">
                    <span>MEM</span>
                    <div className="w-24 h-2 bg-cyan-900 mt-1"><div className="h-full bg-cyan-400 w-[62%]"></div></div>
                </div>
                <div className="flex justify-between text-xs">
                    <span>NET</span>
                    <div className="w-24 h-2 bg-cyan-900 mt-1"><div className="h-full bg-cyan-400 w-[94%]"></div></div>
                </div>
            </div>
        </div>
        
        {/* Hex Stream */}
        <div className="opacity-70 text-[10px] leading-3 h-32 overflow-hidden mask-image-linear-to-b">
            {hexStream.map((hex, i) => (
                <div key={i} className={i === 0 ? "text-white" : "text-cyan-700"}>0x{hex} ... MEM_ADDR_{i}</div>
            ))}
        </div>
      </div>

      {/* Top Right Header */}
      <div className="absolute top-8 right-8 text-right">
        <h1 className="text-6xl font-black italic tracking-tighter hud-text-glow opacity-90">
            J.A.R.V.I.S.
        </h1>
        <div className="flex items-center justify-end gap-3 mt-2">
            <span className="text-xl tracking-widest">{time.toLocaleTimeString()}</span>
            <Clock className="w-5 h-5 animate-spin-slow" />
        </div>
        <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-cyan-500 to-transparent mt-2"></div>
      </div>

      {/* Bottom Left Hand Status */}
      <div className="absolute bottom-8 left-8 flex items-end gap-4">
        <div className="border border-cyan-500/30 p-2 bg-black/50">
            <div className="text-[10px] mb-1">HAND TRACKING</div>
            <div className="flex gap-2">
                <div className={`w-16 h-8 border flex items-center justify-center text-xs ${handResults?.handedness.some(h => h.categoryName === 'Left') ? 'bg-cyan-500/20 border-cyan-400 text-white' : 'border-cyan-900 text-cyan-900'}`}>
                    LEFT
                </div>
                <div className={`w-16 h-8 border flex items-center justify-center text-xs ${handResults?.handedness.some(h => h.categoryName === 'Right') ? 'bg-cyan-500/20 border-cyan-400 text-white' : 'border-cyan-900 text-cyan-900'}`}>
                    RIGHT
                </div>
            </div>
        </div>
      </div>

      {/* Draggable Geo Panel (Right Side) */}
      <div 
        ref={panelRef}
        className="absolute w-80 bg-black/60 border border-cyan-500/50 backdrop-blur-md p-0 flex flex-col transition-colors duration-200"
        style={{ top: 0, left: 0 }} // Managed by ref logic
      >
        <div className="bg-cyan-500/10 p-2 flex items-center justify-between border-b border-cyan-500/30">
            <div className="flex items-center gap-2">
                <Globe className="w-4 h-4" />
                <span className="text-sm font-bold">GEO-INTEL</span>
            </div>
            <Activity className="w-4 h-4 animate-pulse" />
        </div>
        <div className="p-4 space-y-4">
            <div className="text-center py-4 border border-cyan-500/20 bg-cyan-900/10">
                <div className="text-[10px] text-cyan-400 uppercase tracking-widest mb-1">Target Region</div>
                <div className="text-2xl font-bold text-white hud-text-glow">{activeContinent}</div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-cyan-900/20 p-2">
                    <div className="text-cyan-600">POPULATION</div>
                    <div className="text-white">{(Math.random() * 10).toFixed(2)}B</div>
                </div>
                <div className="bg-cyan-900/20 p-2">
                    <div className="text-cyan-600">THREAT LVL</div>
                    <div className="text-red-400 animate-pulse">ELEVATED</div>
                </div>
            </div>

            <div className="relative h-32 border border-cyan-900/50 overflow-hidden bg-black">
                {/* Fake Scanning Lines */}
                <div className="absolute inset-0 bg-[linear-gradient(transparent_50%,rgba(0,255,255,0.1)_50%)] bg-[length:100%_4px]"></div>
                <div className="absolute top-0 left-0 right-0 h-1 bg-cyan-500 shadow-[0_0_10px_#00ffff] animate-scanline"></div>
                <div className="p-2 text-[10px] font-mono text-cyan-300/70">
                    SCANNING TOPOGRAPHY...<br/>
                    LAT: {(Math.random() * 180 - 90).toFixed(4)}<br/>
                    LNG: {(Math.random() * 360 - 180).toFixed(4)}<br/>
                    UPLINK ESTABLISHED.
                </div>
            </div>
        </div>
      </div>

      {/* Decorative Crosshairs */}
      <Crosshair className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 text-cyan-900/20 stroke-1" />
      <div className="absolute bottom-10 right-10 w-20 h-20 border-r-2 border-b-2 border-cyan-500 opacity-50"></div>
      <div className="absolute top-10 left-10 w-20 h-20 border-l-2 border-t-2 border-cyan-500 opacity-50"></div>

    </div>
  );
};
