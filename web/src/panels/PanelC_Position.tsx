import PanelShell from "../components/PanelShell";
import type { BoatSummary } from "../types/boat";

function formatAgo(ms: number) {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

export default function PanelC_Position({
  mode,
  selectedBoat,
}: {
  mode: "overview" | "detail";
  selectedBoat: BoatSummary | null;
}) {
  return (
    <PanelShell
      title="C. Position"
      headerRight={
        selectedBoat ? (
          <span style={{ fontSize: 12, color: "#6B7280" }}>
            {selectedBoat.stale ? "stale" : "live"}
          </span>
        ) : (
          <span style={{ fontSize: 12, color: "#6B7280" }}>N/A</span>
        )
      }
    >
      {!selectedBoat ? (
        <div style={{ color: "#6B7280" }}>
          보트를 선택하면 위치/궤적 정보를 표시합니다.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div>
            <b>ID</b>: {selectedBoat.boat_id}
          </div>
          <div>
            <b>pos</b>: x={selectedBoat.pos.x.toFixed(2)}, y=
            {selectedBoat.pos.y.toFixed(2)}, z={selectedBoat.pos.z.toFixed(2)}
          </div>
          <div>
            <b>seq</b>: {selectedBoat.seq} / <b>status</b>:{" "}
            {selectedBoat.status}
          </div>
          <div style={{ fontSize: 12, color: "#6B7280" }}>
            last seen:{" "}
            {formatAgo(Math.max(0, Date.now() - selectedBoat.received_at))} ago
          </div>

          <div
            style={{
              marginTop: 8,
              height: mode === "detail" ? 320 : 180,
              border: "1px dashed #D1D5DB",
              borderRadius: 12,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#6B7280",
            }}
          >
            Map / Trajectory placeholder
          </div>
        </div>
      )}
    </PanelShell>
  );
}
