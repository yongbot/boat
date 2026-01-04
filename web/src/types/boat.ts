export type Boat = {
  boat_id: string;
  ts_ms: number;
  pos: { x: number; y: number; z: number };
  seq: number;
  status: string;
  received_at: number;
};
