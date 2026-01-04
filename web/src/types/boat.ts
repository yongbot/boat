export type BoatResources = {
  camera?: {
    mjpeg_url: string;
  };
};

export type BoatSummary = {
  boat_id: string;
  received_at: number;

  // telemetry
  ts_ms: number;
  seq: number;
  status: string;
  pos: { x: number; y: number; z: number };

  // ✅ 선택지 1 스키마: resources 아래로 이동
  resources?: BoatResources;

  stale: boolean;
};
