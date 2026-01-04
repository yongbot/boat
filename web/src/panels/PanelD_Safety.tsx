import type { Boat } from "../types/boat";
import PanelShell from "../components/PanelShell";

export default function PanelD_Safety({
  mode,
  selectedBoat,
  stale,
}: {
  mode: "overview" | "detail";
  selectedBoat: Boat | null;
  stale: boolean;
}) {
  return (
    <PanelShell
      title="D. Safety"
      headerRight={
        selectedBoat ? (
          <span style={{ fontSize: 12, color: "#6B7280" }}>
            {stale ? "stale" : "live"}
          </span>
        ) : (
          <span style={{ fontSize: 12, color: "#6B7280" }}>N/A</span>
        )
      }
    >
      {!selectedBoat ? (
        <div style={{ color: "#6B7280" }}>
          보트를 선택하면 안전 상태를 표시합니다.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div>
            <b>ID</b>: {selectedBoat.boat_id}
          </div>
          <div>
            <b>Status</b>: {selectedBoat.status}
          </div>

          <div style={{ fontSize: 12, color: "#6B7280" }}>
            (placeholder) 배터리/전류/온도/RPM 등은 telemetry 스키마 추가 후
            표시
          </div>

          <div
            style={{
              height: mode === "detail" ? 320 : 180,
              border: "1px dashed #D1D5DB",
              borderRadius: 12,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#6B7280",
            }}
          >
            Safety charts placeholder
          </div>
        </div>
      )}
    </PanelShell>
  );
}
