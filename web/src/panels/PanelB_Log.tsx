import PanelShell from "../components/PanelShell";
import type { BoatSummary } from "../types/boat";

function formatAgo(ms: number) {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

export default function PanelB_Log({
  mode,
  boats,
  selectedBoatId,
}: {
  mode: "overview" | "detail";
  boats: BoatSummary[];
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
          (현재는 요약 표시) 나중에 /boats/:id/state 및 이벤트 토픽을 붙여 확장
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
                {b.stale ? " (stale)" : ""}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </PanelShell>
  );
}
