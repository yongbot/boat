export type BoatSummary = {
  boat_id: string;
  received_at: number;
  ts_ms: number;
  seq: number;
  status: string;
  pos: { x: number; y: number; z: number };
  cam_mjpeg_url: string | null;
  stale: boolean;
};
