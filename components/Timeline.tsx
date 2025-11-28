import React, { useEffect, useRef } from 'react';
import { Packet } from '../types';

interface TimelineProps {
  packets: Packet[];
  currentTime: number;
}

const Timeline: React.FC<TimelineProps> = ({ packets, currentTime }) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto scroll to right
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollLeft = scrollRef.current.scrollWidth;
    }
  }, [packets.length, currentTime]);

  // We visualize a window of time (0 to currentTime + buffer)
  const pxPerMs = 4;
  const totalWidth = Math.max((currentTime + 50) * pxPerMs, 800);

  return (
    <div className="w-full bg-slate-900 border border-slate-700 rounded-lg p-4 mt-4">
      <h3 className="text-sm font-semibold text-slate-300 mb-2">Timing Analysis (Time axis →)</h3>
      <div 
        ref={scrollRef}
        className="w-full overflow-x-auto h-32 relative bg-slate-950 rounded border border-slate-800"
      >
        <div style={{ width: `${totalWidth}px`, height: '100%' }} className="relative">
          
          {/* Time Grids every 10ms */}
          {Array.from({ length: Math.ceil((currentTime + 50) / 10) }).map((_, i) => (
            <div 
              key={i} 
              className="absolute top-0 bottom-0 border-l border-slate-800 text-[9px] text-slate-600 pl-1 pt-1"
              style={{ left: `${i * 10 * pxPerMs}px` }}
            >
              {i * 10}ms
            </div>
          ))}

          {/* Packets */}
          {packets.map((pkt) => (
            <React.Fragment key={pkt.id}>
              {/* Creation Marker */}
              <div 
                className="absolute w-2 h-2 bg-blue-500 rounded-full top-4 z-10"
                style={{ left: `${pkt.creationTime * pxPerMs}px`, transform: 'translateX(-50%)' }}
                title={`Packet ${pkt.id} Created at ${pkt.creationTime}ms`}
              />
              
              {/* Wait Bar (if flushed) */}
              {pkt.flushTime && (
                <div 
                  className="absolute h-1 bg-yellow-500/50 top-5"
                  style={{ 
                    left: `${pkt.creationTime * pxPerMs}px`, 
                    width: `${(pkt.flushTime - pkt.creationTime) * pxPerMs}px` 
                  }}
                />
              )}

              {/* Flush Marker */}
              {pkt.flushTime && (
                <div 
                  className="absolute w-2 h-2 bg-green-500 rounded-full top-4 z-10"
                  style={{ left: `${pkt.flushTime * pxPerMs}px`, transform: 'translateX(-50%)' }}
                  title={`Packet ${pkt.id} Flushed at ${pkt.flushTime}ms`}
                />
              )}

              {/* ID Label */}
              <div 
                className="absolute top-8 text-[10px] text-slate-400"
                style={{ left: `${pkt.creationTime * pxPerMs}px`, transform: 'translateX(-50%)' }}
              >
                #{pkt.id}
              </div>
            </React.Fragment>
          ))}
          
          {/* Current Time Indicator */}
          <div 
            className="absolute top-0 bottom-0 w-0.5 bg-red-500 z-20"
            style={{ left: `${currentTime * pxPerMs}px` }}
          />
        </div>
      </div>
      <div className="flex gap-4 mt-2 text-[10px] text-slate-500">
        <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-blue-500"></div> App Writes (12ms)</span>
        <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-green-500"></div> Driver Flushes (Grouped)</span>
        <span className="flex items-center gap-1"><div className="h-1 w-4 bg-yellow-500/50"></div> Wait Time (Jitter)</span>
      </div>
    </div>
  );
};

export default Timeline;