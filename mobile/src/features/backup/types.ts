export interface SensorReading {
  timestamp: string;
  temperature?: number;
  humidity?: number;
  moisture?: number;
  ammonia?: number;
}

export interface DayReading {
  drawerId: string;
  date: string;
  readings: SensorReading[];
}
