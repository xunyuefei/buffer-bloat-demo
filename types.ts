export interface Packet {
  id: number;
  creationTime: number; // When app sent it
  bufferEntryTime: number | null; // When it entered driver buffer
  flushTime: number | null; // When driver sent it to USB
  status: 'APP' | 'BUFFER' | 'USB' | 'BLOCKED';
  x?: number; // Visual coordinates
  y?: number;
}

export interface SimulationState {
  currentTime: number;
  packets: Packet[];
  timerStart: number | null; // When the 16ms timer started. Null if timer inactive.
  isBufferFull: boolean;
  packetsInQueue: number;
}

export const CONSTANTS = {
  APP_INTERVAL: 12, // ms
  DRIVER_LATENCY: 16, // ms
  BUFFER_CAPACITY: 5, // Small capacity to demonstrate bloat easily
  SIMULATION_SPEED_MULTIPLIER: 0.5, // Visual speed
};