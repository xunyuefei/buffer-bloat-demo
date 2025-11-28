import React, { useState, useEffect, useRef, useCallback } from 'react';
import SimulationCanvas from './components/SimulationCanvas';
import Timeline from './components/Timeline';
import { CONSTANTS, Packet, SimulationState } from './types';
import { Play, Pause, RotateCcw, FastForward, StepForward } from 'lucide-react';

const App: React.FC = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  
  // Simulation State
  const [simState, setSimState] = useState<SimulationState>({
    currentTime: 0,
    packets: [],
    timerStart: null,
    isBufferFull: false,
    packetsInQueue: 0
  });

  const [nextPacketId, setNextPacketId] = useState(1);
  const requestRef = useRef<number>(0);
  const lastUpdateRef = useRef<number>(0);

  // Core Simulation Logic Step
  const stepSimulation = useCallback(() => {
    setSimState((prev) => {
      let { currentTime, packets, timerStart, isBufferFull } = prev;
      
      // Increment time (discrete steps for logic, but rendered smoothly)
      // We simulate 1ms per step logic, but run multiple steps if speed is high
      const nextTime = currentTime + 1;
      
      let nextPackets = [...packets];
      let nextTimerStart = timerStart;
      let nextIsBufferFull = isBufferFull;

      // 1. APP LAYER: Generate Packet every 12ms
      if (nextTime > 0 && nextTime % CONSTANTS.APP_INTERVAL === 0) {
        // Count packets currently in buffer
        const inBufferCount = nextPackets.filter(p => p.status === 'BUFFER').length;
        
        if (inBufferCount >= CONSTANTS.BUFFER_CAPACITY) {
          nextIsBufferFull = true;
          // Create a blocked packet for visual effect, but it doesn't enter buffer
           // Actually, let's just mark buffer full state
        } else {
          // Add new packet
          nextPackets.push({
            id: nextPacketId, // We need to manage ID outside of setSimState for purity, but for this demo utilizing the closure var is okay if we are careful, or better: derive ID from packets.length
            creationTime: nextTime,
            bufferEntryTime: nextTime + 1, // Visual delay
            flushTime: null,
            status: 'APP' // Will switch to buffer shortly
          });
          // Increment ID side effect (react specific quirk, usually better in reducer)
          setNextPacketId(id => id + 1);
          
          nextIsBufferFull = false;
        }
      }

      // 2. BUFFER ENTRY LOGIC
      // Move packets from APP to BUFFER status after small delay
      nextPackets = nextPackets.map(p => {
        if (p.status === 'APP' && nextTime >= p.creationTime + 2) {
          return { ...p, status: 'BUFFER' };
        }
        return p;
      });

      // 3. DRIVER TIMER LOGIC
      const packetsInBuffer = nextPackets.filter(p => p.status === 'BUFFER');
      
      if (packetsInBuffer.length > 0) {
        // If timer is not running, start it!
        // IMPORTANT: The timer starts when the FIRST data arrives in an empty buffer (or resets after flush)
        if (nextTimerStart === null) {
          // Timer starts exactly when the packet arrived in buffer (simplified to current time for simulation flow)
          nextTimerStart = nextTime;
        }
      } else {
        // Buffer empty, timer idle
        nextTimerStart = null;
      }

      // 4. FLUSH LOGIC
      // If timer running and hits 16ms
      if (nextTimerStart !== null && (nextTime - nextTimerStart) >= CONSTANTS.DRIVER_LATENCY) {
        // FLUSH!
        nextPackets = nextPackets.map(p => {
          if (p.status === 'BUFFER') {
            return { ...p, status: 'USB', flushTime: nextTime };
          }
          return p;
        });
        // Reset timer
        nextTimerStart = null;
      }

      return {
        currentTime: nextTime,
        packets: nextPackets,
        timerStart: nextTimerStart,
        isBufferFull: nextIsBufferFull,
        packetsInQueue: nextPackets.filter(p => p.status === 'BUFFER').length
      };
    });
  }, [nextPacketId]); // Dependency on ID state is tricky here, but manageable for this scale

  // Animation Loop
  const animate = (time: number) => {
    if (!isPlaying) {
      lastUpdateRef.current = time;
      requestRef.current = requestAnimationFrame(animate);
      return;
    }

    const delta = time - lastUpdateRef.current;
    
    // Control speed. 
    // Normal: 1 tick per 50ms real time?
    // We want 1ms sim time to pass.
    // Let's execute 'step' based on speed.
    const threshold = 100 / speed; 
    
    if (delta > threshold) {
      stepSimulation();
      lastUpdateRef.current = time;
    }

    requestRef.current = requestAnimationFrame(animate);
  };

  useEffect(() => {
    requestRef.current = requestAnimationFrame(animate);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [isPlaying, speed, stepSimulation]);

  const handleReset = () => {
    setIsPlaying(false);
    setSimState({
      currentTime: 0,
      packets: [],
      timerStart: null,
      isBufferFull: false,
      packetsInQueue: 0
    });
    setNextPacketId(1);
  };

  return (
    <div className="min-h-screen p-8 max-w-5xl mx-auto font-sans">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-blue-400 mb-2">Serial Buffer Bloat Visualization</h1>
        <p className="text-slate-400 max-w-2xl">
          Demonstrating the conflict between a <span className="text-blue-300 font-mono">12ms Application Cycle</span> and a <span className="text-yellow-300 font-mono">16ms Driver Latency Timer</span>.
          Notice how packets get "locked" in the buffer and flushed in groups, destroying real-time control.
        </p>
      </header>

      <main className="space-y-6">
        
        {/* Controls */}
        <div className="flex flex-wrap items-center gap-4 bg-slate-800 p-4 rounded-lg border border-slate-700">
          <button 
            onClick={() => setIsPlaying(!isPlaying)}
            className={`flex items-center gap-2 px-4 py-2 rounded font-bold transition-colors ${isPlaying ? 'bg-yellow-600 hover:bg-yellow-500' : 'bg-green-600 hover:bg-green-500'}`}
          >
            {isPlaying ? <><Pause size={18} /> Pause</> : <><Play size={18} /> Play Simulation</>}
          </button>

          <button 
            onClick={stepSimulation}
            disabled={isPlaying}
            className="flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded disabled:opacity-50"
          >
            <StepForward size={18} /> Step (+1ms)
          </button>

          <button 
            onClick={handleReset}
            className="flex items-center gap-2 px-4 py-2 bg-red-900/50 hover:bg-red-900 rounded text-red-200"
          >
            <RotateCcw size={18} /> Reset
          </button>

          <div className="h-8 w-[1px] bg-slate-600 mx-2"></div>

          <div className="flex items-center gap-3">
            <span className="text-sm text-slate-400">Speed:</span>
            <input 
              type="range" 
              min="1" 
              max="20" 
              value={speed} 
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="w-32 accent-blue-500"
            />
            <span className="text-xs font-mono text-slate-500">{speed}x</span>
          </div>
          
          <div className="ml-auto text-xl font-mono text-blue-300">
            T = {simState.currentTime}ms
          </div>
        </div>

        {/* Main Canvas */}
        <SimulationCanvas 
          currentTime={simState.currentTime}
          packets={simState.packets}
          timerStart={simState.timerStart}
          packetsInQueue={simState.packetsInQueue}
          isBufferFull={simState.isBufferFull}
        />

        {/* Timeline Analysis */}
        <Timeline 
          packets={simState.packets} 
          currentTime={simState.currentTime} 
        />

        {/* Explanation Cards */}
        <div className="grid md:grid-cols-3 gap-4 mt-8">
          <div className="bg-slate-800/50 p-4 rounded border border-slate-700">
            <h3 className="text-blue-400 font-bold mb-2">1. The Source (App)</h3>
            <p className="text-sm text-slate-300">
              The Python script writes data rigidly every <strong>12ms</strong>. It assumes the data leaves immediately.
            </p>
          </div>
          <div className="bg-slate-800/50 p-4 rounded border border-slate-700">
            <h3 className="text-yellow-400 font-bold mb-2">2. The Bottleneck (Driver)</h3>
            <p className="text-sm text-slate-300">
              The USB driver waits for <strong>16ms</strong> to bundle data for efficiency. Packet #1 waits. Packet #2 arrives before the timer ends. Both leave at T=16.
            </p>
          </div>
          <div className="bg-slate-800/50 p-4 rounded border border-slate-700">
            <h3 className="text-green-400 font-bold mb-2">3. The Result (Jitter)</h3>
            <p className="text-sm text-slate-300">
              The USB bus sees data bursts at 16ms, 32ms, 48ms... The original 12ms rhythm is destroyed, causing servo motor stutter.
            </p>
          </div>
        </div>

      </main>
    </div>
  );
};

export default App;