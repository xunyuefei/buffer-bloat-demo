import React, { useMemo } from 'react';
import { Packet, CONSTANTS } from '../types';

interface SimulationCanvasProps {
  currentTime: number;
  packets: Packet[];
  timerStart: number | null;
  packetsInQueue: number;
  isBufferFull: boolean;
}

const SimulationCanvas: React.FC<SimulationCanvasProps> = ({
  currentTime,
  packets,
  timerStart,
  packetsInQueue,
  isBufferFull,
}) => {
  // SVG Dimensions
  const width = 800;
  const height = 400;

  // Layout Constants
  const appY = 50;
  const bufferY = 180;
  const usbY = 320;
  
  const startX = 100;
  const bufferX = 400;
  const endX = 700;

  // Calculate Timer Progress
  const timerProgress = useMemo(() => {
    if (timerStart === null) return 0;
    const elapsed = currentTime - timerStart;
    const progress = Math.min(elapsed / CONSTANTS.DRIVER_LATENCY, 1);
    return progress;
  }, [currentTime, timerStart]);

  // Determine positions of packets based on status and time
  const renderPackets = packets.map((pkt) => {
    let x = 0;
    let y = 0;
    let opacity = 1;

    if (pkt.status === 'APP') {
      // Moving from App to Buffer
      const age = currentTime - pkt.creationTime;
      const travelDuration = 4; // visual ms to travel
      const progress = Math.min(age / travelDuration, 1);
      
      x = startX + (bufferX - startX) * progress;
      y = appY + (bufferY - appY) * progress;
      
      // Arc slightly
      y -= Math.sin(progress * Math.PI) * 20;

    } else if (pkt.status === 'BUFFER') {
      // Sitting in buffer
      // Stack them visually
      const indexInBuffer = packets
        .filter(p => p.status === 'BUFFER' && p.id < pkt.id)
        .length;
      
      x = bufferX - 20 + (indexInBuffer * 12); // Slightly offset
      y = bufferY + 20; // Inside the bucket

    } else if (pkt.status === 'USB') {
      // Moving away
      if (!pkt.flushTime) return null;
      const age = currentTime - pkt.flushTime;
      const travelDuration = 8; 
      const progress = Math.min(age / travelDuration, 1);

      x = bufferX + (endX - bufferX) * progress;
      y = bufferY + (usbY - bufferY) * progress;
      
      if (progress >= 1) opacity = 0.5; // Fade out at end
    } else if (pkt.status === 'BLOCKED') {
        x = startX;
        y = appY;
    }

    // Color coding
    let color = '#60a5fa'; // Blue (App)
    if (pkt.status === 'BUFFER') color = '#facc15'; // Yellow (Wait)
    if (pkt.status === 'USB') color = '#4ade80'; // Green (Go)
    if (pkt.status === 'BLOCKED') color = '#ef4444'; // Red

    return (
      <g key={pkt.id} style={{ transition: 'opacity 0.2s' }} opacity={opacity}>
        <rect
          x={x - 10}
          y={y - 10}
          width={20}
          height={20}
          rx={4}
          fill={color}
          stroke="#fff"
          strokeWidth="2"
        />
        <text x={x} y={y + 4} textAnchor="middle" fontSize="10" fill="#1e293b" fontWeight="bold">
          {pkt.id}
        </text>
      </g>
    );
  });

  // Timer Visuals
  const timerRadius = 30;
  const circumference = 2 * Math.PI * timerRadius;
  const offset = circumference - timerProgress * circumference;

  return (
    <div className="w-full bg-slate-800 rounded-xl overflow-hidden shadow-2xl border border-slate-700">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
        {/* Definition for gradients/markers */}
        <defs>
          <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="0" refY="3.5" orient="auto">
            <polygon points="0 0, 10 3.5, 0 7" fill="#64748b" />
          </marker>
        </defs>

        {/* --- APP LAYER --- */}
        <text x="20" y={appY + 5} fill="#94a3b8" fontWeight="bold" fontSize="14">Application (Python)</text>
        <line x1="160" y1={appY} x2={width - 50} y2={appY} stroke="#334155" strokeWidth="2" strokeDasharray="5,5" />
        <circle cx={startX} cy={appY} r="15" fill="#3b82f6" fillOpacity="0.2" stroke="#3b82f6" />
        <text x={startX} y={appY - 25} textAnchor="middle" fill="#60a5fa" fontSize="12">Generation (12ms)</text>

        {/* --- BUFFER LAYER (DRIVER) --- */}
        <g transform={`translate(${bufferX}, ${bufferY})`}>
          {/* Bucket Container */}
          <path d="M -50 -30 L -50 40 Q 0 60 50 40 L 50 -30" fill="#1e293b" stroke="#94a3b8" strokeWidth="4" />
          <text x="0" y="80" textAnchor="middle" fill="#cbd5e1" fontWeight="bold">OS Driver Buffer</text>
          <text x="0" y="100" textAnchor="middle" fill={isBufferFull ? "#ef4444" : "#64748b"} fontSize="12">
             {packetsInQueue} / {CONSTANTS.BUFFER_CAPACITY} Items
          </text>
          
          {/* Latency Timer Visualization */}
          <g transform="translate(120, 0)">
             <circle cx="0" cy="0" r={timerRadius} stroke="#334155" strokeWidth="6" fill="none" />
             <circle 
                cx="0" cy="0" r={timerRadius} 
                stroke={timerStart !== null ? "#facc15" : "none"} 
                strokeWidth="6" 
                fill="none" 
                strokeDasharray={circumference} 
                strokeDashoffset={offset}
                transform="rotate(-90)"
             />
             <text x="0" y="5" textAnchor="middle" fill="#fff" fontWeight="bold" fontSize="14">
               {timerStart !== null ? (CONSTANTS.DRIVER_LATENCY - (currentTime - timerStart)).toFixed(0) : "16"}
             </text>
             <text x="0" y="45" textAnchor="middle" fill="#94a3b8" fontSize="10">Latency Timer (ms)</text>
          </g>
        </g>

        {/* --- USB LAYER --- */}
        <text x="20" y={usbY + 5} fill="#94a3b8" fontWeight="bold" fontSize="14">USB Bus</text>
        <line x1="100" y1={usbY} x2={width - 50} y2={usbY} stroke="#334155" strokeWidth="4" />
        <text x={endX} y={usbY + 30} textAnchor="middle" fill="#4ade80" fontSize="12">Hardware</text>

        {/* Arrows connecting layers */}
        {/* App to Buffer */}
        <path d={`M ${startX + 20} ${appY} Q ${bufferX - 60} ${appY} ${bufferX - 50} ${bufferY - 40}`} fill="none" stroke="#475569" strokeWidth="2" markerEnd="url(#arrowhead)" />
        
        {/* Buffer to USB */}
        <path d={`M ${bufferX} ${bufferY + 50} Q ${bufferX} ${usbY} ${bufferX + 50} ${usbY}`} fill="none" stroke="#475569" strokeWidth="2" markerEnd="url(#arrowhead)" />

        {/* Dynamic Packets */}
        {renderPackets}

      </svg>
      
      {/* Legend */}
      <div className="flex justify-center gap-6 pb-4 text-xs text-slate-400 border-t border-slate-700 pt-3">
        <div className="flex items-center gap-2"><div className="w-3 h-3 bg-blue-400 rounded"></div> App Send (T=0, 12, 24...)</div>
        <div className="flex items-center gap-2"><div className="w-3 h-3 bg-yellow-400 rounded"></div> Buffered (Waiting for Timer)</div>
        <div className="flex items-center gap-2"><div className="w-3 h-3 bg-green-400 rounded"></div> Transmitted (Flush)</div>
        <div className="flex items-center gap-2"><div className="w-3 h-3 bg-red-500 rounded"></div> Blocked (Overflow)</div>
      </div>
    </div>
  );
};

export default SimulationCanvas;