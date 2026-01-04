import type { Boat } from "../types/boat";
import PanelShell from "../components/PanelShell";
import { formatAgo } from "../utils/time";

export default function PanelB_Log({
  mode,
  boats,
  selectedBoatId,
}: {
  mode: "overview" | "detail";
  boats: Boat[];
  selectedBoatId: string | null;
}) {
  const list = boats
    .slice()
    .sort((a, b) => b.received_at - a.received_at)
    .slice(0, mode === "detail" ? 30 : 6);

  return (
    <PanelShell
      title="B. Event / Telemetry Log"
      headerRight={
        <span style={{ fontSize: 12, color: "#6B7280" }}>
          {mode === "detail" ? "detail" : "overview"}
        </span>
      }
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ fontSize: 12, color: "#6B7280" }}>
          (지금은 예시) 요약 → 상세 구조로 확장 예정
        </div>

        <div>
          <b>Selected</b>: {selectedBoatId ?? "None"}
        </div>

        <div style={{ borderTop: "1px solid #F3F4F6", paddingTop: 10 }}>
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            {list.map((b) => (
              <li key={b.boat_id}>
                {b.boat_id} / {b.status} / last seen{" "}
                {formatAgo(Math.max(0, Date.now() - b.received_at))} ago
              </li>
            ))}
          </ul>
        </div>
      </div>
    </PanelShell>
  );
}
